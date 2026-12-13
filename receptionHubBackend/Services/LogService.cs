using System.Security.Claims;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Services
{
    /// <summary>
    /// Logovi se upisuju kroz VLASTITI DbContext (zaseban scope) tako da:
    ///  - neuspješan SaveChanges u kontroleru ne "povuče" i log (i obrnuto),
    ///  - logovanje nikad ne obori zahtjev (greške pri logovanju se gutaju).
    /// Info logovi za obične GET zahtjeve se preskaču - to su bili dodatni round-tripovi
    /// prema bazi na svakom učitavanju liste, bez stvarne vrijednosti za audit.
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

        public Task LogInfoAsync(string poruka, string? izvor = null)
        {
            if (HttpMethods.IsGet(_httpContextAccessor.HttpContext?.Request.Method ?? ""))
            {
                return Task.CompletedTask;
            }
            return LogAsync(TipLoga.Info, poruka, null, null, izvor);
        }

        public Task LogUpozorenjeAsync(string poruka, string? izvor = null) =>
            LogAsync(TipLoga.Upozorenje, poruka, null, null, izvor);

        public Task LogGreskuAsync(string poruka, Exception? ex = null, string? izvor = null)
        {
            if (ex != null)
            {
                _logger.LogError(ex, "{Poruka}", poruka);
            }
            var detalji = ex == null ? null : $"{ex.Message}{(ex.InnerException != null ? " | " + ex.InnerException.Message : "")}";
            return LogAsync(TipLoga.Greska, poruka, Skrati(detalji, 4000), ex?.StackTrace, izvor);
        }

        public Task LogAkcijuAsync(string poruka, int? recepcionerId = null, int? gostId = null)
        {
            if (recepcionerId is null or 0)
            {
                var id = _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                recepcionerId = int.TryParse(id, out var parsed) ? parsed : null;
            }
            return LogAsync(TipLoga.Audit, poruka, null, null, "Korisnička akcija", recepcionerId, gostId);
        }

        public async Task LogHttpZahtjevAsync(string metoda, string putanja, int statusKod, long trajanjeMs)
        {
            var httpContext = _httpContextAccessor.HttpContext;
            var userId = httpContext?.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            var log = new Log
            {
                Vrijeme = DateTime.UtcNow,
                Tip = statusKod >= 400 ? TipLoga.Upozorenje : TipLoga.Info,
                Poruka = $"{metoda} {putanja} - {statusKod} ({trajanjeMs}ms)",
                HttpMetoda = metoda,
                Putanja = Skrati(putanja, 500),
                StatusKod = statusKod,
                TrajanjeMs = trajanjeMs,
                IPAdresa = httpContext?.Connection?.RemoteIpAddress?.ToString(),
                UserAgent = Skrati(httpContext?.Request?.Headers["User-Agent"].ToString(), 500),
                KorisnickoIme = Skrati(httpContext?.User?.Identity?.Name, 100),
                RecepcionerId = int.TryParse(userId, out int id) ? id : null,
                Izvor = "HTTP",
            };

            await SpremiAsync(log);
        }

        private async Task LogAsync(
            TipLoga tip,
            string poruka,
            string? detalji = null,
            string? stackTrace = null,
            string? izvor = null,
            int? recepcionerId = null,
            int? gostId = null
        )
        {
            var httpContext = _httpContextAccessor.HttpContext;

            var log = new Log
            {
                Vrijeme = DateTime.UtcNow,
                Tip = tip,
                Poruka = Skrati(poruka, 1000)!,
                Detalji = detalji,
                StackTrace = stackTrace,
                Izvor = Skrati(izvor, 200),
                RecepcionerId = recepcionerId,
                GostId = gostId,
                KorisnickoIme = Skrati(httpContext?.User?.Identity?.Name, 100),
                IPAdresa = httpContext?.Connection?.RemoteIpAddress?.ToString(),
                UserAgent = Skrati(httpContext?.Request?.Headers["User-Agent"].ToString(), 500),
                Putanja = Skrati(httpContext?.Request?.Path, 500),
                HttpMetoda = httpContext?.Request?.Method,
                TraceId = System.Diagnostics.Activity.Current?.Id ?? httpContext?.TraceIdentifier,
            };

            await SpremiAsync(log);
        }

        private async Task SpremiAsync(Log log)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var baza = scope.ServiceProvider.GetRequiredService<ReceptionHubDbContext>();
                baza.Logovi.Add(log);
                await baza.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                // Logovanje nikad ne smije srušiti zahtjev
                _logger.LogWarning(ex, "Neuspješan upis loga: {Poruka}", log.Poruka);
            }
        }

        private static string? Skrati(string? s, int max) =>
            s == null ? null : (s.Length > max ? s[..max] : s);
    }
}
