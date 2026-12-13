
namespace receptionHubBackend.Services
{
    public interface ILogService
    {
        Task LogInfoAsync(string message, string? source = null);
        Task LogWarningAsync(string message, string? source = null);
        Task LogErrorAsync(string message, Exception? ex = null, string? source = null);
        Task LogActionAsync(string message, int? receptionistId = null, int? guestId = null);
        Task LogHttpRequestAsync(string method, string path, int statusCode, long durationMs);
    }
}