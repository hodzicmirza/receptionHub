using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Options;
using receptionHubBackend.Models;

namespace receptionHubBackend.Localization;

/// <summary>
/// Global filter: translates messages (message/title), validation errors and notifications
/// into the request's language (Accept-Language: bs -> Bosnian) before the response is sent.
/// Other responses (data lists, PDFs) are not touched.
/// </summary>
public class TranslationFilter : IAsyncResultFilter
{
    private static readonly HashSet<string> MessageKeys = new(StringComparer.OrdinalIgnoreCase)
    {
        "message",
        "title",
        "error",
        "detail",
    };

    public async Task OnResultExecutionAsync(ResultExecutingContext context, ResultExecutionDelegate next)
    {
        if (
            context.Result is ObjectResult { Value: { } value } result
            && ShouldTranslate(result, value)
        )
        {
            var options = context
                .HttpContext.RequestServices.GetRequiredService<IOptions<JsonOptions>>()
                .Value.JsonSerializerOptions;
            var node = JsonSerializer.SerializeToNode(value, value.GetType(), options);
            if (node != null)
            {
                Translate(node, translateAll: false, Translator.IsBosnian(context.HttpContext));
                result.Value = node;
                result.DeclaredType = typeof(JsonNode);
            }
        }

        await next();
    }

    private static bool ShouldTranslate(ObjectResult result, object value) =>
        result.StatusCode >= 400
        || value is ProblemDetails
        || value is Notification or IEnumerable<Notification>
        || value.GetType().Name.Contains("AnonymousType", StringComparison.Ordinal);

    private static void Translate(JsonNode node, bool translateAll, bool bosnian)
    {
        switch (node)
        {
            case JsonObject obj:
                foreach (var (key, child) in obj.ToList())
                {
                    if (child is JsonValue v && v.TryGetValue<string>(out var text))
                    {
                        if (translateAll || MessageKeys.Contains(key))
                            obj[key] = Translator.Localize(text, bosnian);
                    }
                    else if (child != null)
                    {
                        // "errors" from ValidationProblemDetails: { Field: ["message", ...] }
                        Translate(child, translateAll || key.Equals("errors", StringComparison.OrdinalIgnoreCase), bosnian);
                    }
                }
                break;
            case JsonArray array:
                for (var i = 0; i < array.Count; i++)
                {
                    var child = array[i];
                    if (child is JsonValue v && v.TryGetValue<string>(out var text))
                    {
                        if (translateAll)
                            array[i] = Translator.Localize(text, bosnian);
                    }
                    else if (child != null)
                    {
                        Translate(child, translateAll, bosnian);
                    }
                }
                break;
        }
    }
}
