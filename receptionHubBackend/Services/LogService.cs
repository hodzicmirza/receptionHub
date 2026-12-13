using System.Security.Claims;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Services
{
    /// <summary>
    /// Logs are written through their OWN DbContext (separate scope) so that:
    ///  - a failed SaveChanges in a controller does not take the log with it (and vice versa),
    ///  - logging never breaks a request (logging errors are swallowed).
    /// Info logs for plain GET requests are skipped - they were extra round trips
    /// to the database on every list load, with no real audit value.
    /// </summary>
    public class LogService : ILogService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly ILogger<LogService> _logger;

        public LogService(
            IServiceScopeFactory scopeFactory,
            IHttpContextAccessor httpContextAccessor,
            ILogger<LogService> logger
        )
        {
            _scopeFactory = scopeFactory;
            _httpContextAccessor = httpContextAccessor;
            _logger = logger;
        }

        public Task LogInfoAsync(string message, string? source = null)
        {
            if (HttpMethods.IsGet(_httpContextAccessor.HttpContext?.Request.Method ?? ""))
            {
                return Task.CompletedTask;
            }
            return LogAsync(LogType.Info, message, null, null, source);
        }

        public Task LogWarningAsync(string message, string? source = null) =>
            LogAsync(LogType.Warning, message, null, null, source);

        public Task LogErrorAsync(string message, Exception? ex = null, string? source = null)
        {
            if (ex != null)
            {
                _logger.LogError(ex, "{Message}", message);
            }
            var details = ex == null ? null : $"{ex.Message}{(ex.InnerException != null ? " | " + ex.InnerException.Message : "")}";
            return LogAsync(LogType.Error, message, Truncate(details, 4000), ex?.StackTrace, source);
        }

        public Task LogActionAsync(string message, int? receptionistId = null, int? guestId = null)
        {
            if (receptionistId is null or 0)
            {
                var id = _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                receptionistId = int.TryParse(id, out var parsed) ? parsed : null;
            }
            return LogAsync(LogType.Audit, message, null, null, "User action", receptionistId, guestId);
        }

        public async Task LogHttpRequestAsync(string method, string path, int statusCode, long durationMs)
        {
            var httpContext = _httpContextAccessor.HttpContext;
            var userId = httpContext?.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            var log = new Log
            {
                Time = DateTime.UtcNow,
                Type = statusCode >= 400 ? LogType.Warning : LogType.Info,
                Message = $"{method} {path} - {statusCode} ({durationMs}ms)",
                HttpMethod = method,
                Path = Truncate(path, 500),
                StatusCode = statusCode,
                DurationMs = durationMs,
                IpAddress = httpContext?.Connection?.RemoteIpAddress?.ToString(),
                UserAgent = Truncate(httpContext?.Request?.Headers["User-Agent"].ToString(), 500),
                Username = Truncate(httpContext?.User?.Identity?.Name, 100),
                ReceptionistId = int.TryParse(userId, out int id) ? id : null,
                Source = "HTTP",
            };

            await SaveAsync(log);
        }

        private async Task LogAsync(
            LogType type,
            string message,
            string? details = null,
            string? stackTrace = null,
            string? source = null,
            int? receptionistId = null,
            int? guestId = null
        )
        {
            var httpContext = _httpContextAccessor.HttpContext;

            var log = new Log
            {
                Time = DateTime.UtcNow,
                Type = type,
                Message = Truncate(message, 1000)!,
                Details = details,
                StackTrace = stackTrace,
                Source = Truncate(source, 200),
                ReceptionistId = receptionistId,
                GuestId = guestId,
                Username = Truncate(httpContext?.User?.Identity?.Name, 100),
                IpAddress = httpContext?.Connection?.RemoteIpAddress?.ToString(),
                UserAgent = Truncate(httpContext?.Request?.Headers["User-Agent"].ToString(), 500),
                Path = Truncate(httpContext?.Request?.Path, 500),
                HttpMethod = httpContext?.Request?.Method,
                TraceId = System.Diagnostics.Activity.Current?.Id ?? httpContext?.TraceIdentifier,
            };

            await SaveAsync(log);
        }

        private async Task SaveAsync(Log log)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<ReceptionHubDbContext>();
                db.Logs.Add(log);
                await db.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                // Logging must never break the request
                _logger.LogWarning(ex, "Failed to write log entry: {Message}", log.Message);
            }
        }

        private static string? Truncate(string? s, int max) =>
            s == null ? null : (s.Length > max ? s[..max] : s);
    }
}
