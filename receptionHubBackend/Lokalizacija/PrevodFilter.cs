using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Options;
using receptionHubBackend.Models;

namespace receptionHubBackend.Lokalizacija;

/// <summary>
/// Globalni filter: kada klijent traži engleski (Accept-Language: en), prevodi
/// poruke (poruka/naslov), greške validacije i notifikacije prije slanja odgovora.
/// Ostali odgovori (liste podataka, PDF-ovi) se ne diraju.
/// </summary>
public class PrevodFilter : IAsyncResultFilter
{
    private static readonly HashSet<string> KljuceviPoruka = new(StringComparer.OrdinalIgnoreCase)
    {
        "poruka",
        "naslov",
        "greska",
        "title",
        "detail",
    };

    public async Task OnResultExecutionAsync(ResultExecutingContext context, ResultExecutionDelegate next)
    {
        if (
            Prevodilac.JeEngleski(context.HttpContext)
            && context.Result is ObjectResult { Value: { } vrijednost } rezultat
            && TrebaPrevesti(rezultat, vrijednost)
        )
        {
            var opcije = context
                .HttpContext.RequestServices.GetRequiredService<IOptions<JsonOptions>>()
                .Value.JsonSerializerOptions;
            var cvor = JsonSerializer.SerializeToNode(vrijednost, vrijednost.GetType(), opcije);
            if (cvor != null)
            {
                Prevedi(cvor, prevodiSve: false);
                rezultat.Value = cvor;
                rezultat.DeclaredType = typeof(JsonNode);
            }
        }

        await next();
    }

    private static bool TrebaPrevesti(ObjectResult rezultat, object vrijednost) =>
        rezultat.StatusCode >= 400
        || vrijednost is ProblemDetails
        || vrijednost is Notifikacija or IEnumerable<Notifikacija>
        || vrijednost.GetType().Name.Contains("AnonymousType", StringComparison.Ordinal);

    private static void Prevedi(JsonNode cvor, bool prevodiSve)
    {
        switch (cvor)
        {
            case JsonObject objekat:
                foreach (var (kljuc, dijete) in objekat.ToList())
                {
                    if (dijete is JsonValue v && v.TryGetValue<string>(out var tekst))
                    {
                        if (prevodiSve || KljuceviPoruka.Contains(kljuc))
                            objekat[kljuc] = Prevodilac.UEngleski(tekst);
                    }
                    else if (dijete != null)
                    {
                        // "errors" iz ValidationProblemDetails: { Polje: ["poruka", ...] }
                        Prevedi(dijete, prevodiSve || kljuc.Equals("errors", StringComparison.OrdinalIgnoreCase));
                    }
                }
                break;
            case JsonArray niz:
                for (var i = 0; i < niz.Count; i++)
                {
                    var dijete = niz[i];
                    if (dijete is JsonValue v && v.TryGetValue<string>(out var tekst))
                    {
                        if (prevodiSve)
                            niz[i] = Prevodilac.UEngleski(tekst);
                    }
                    else if (dijete != null)
                    {
                        Prevedi(dijete, prevodiSve);
                    }
                }
                break;
        }
    }
}
