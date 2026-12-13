using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Models.DTOs;

public class LogDto
{
    public int Id { get; set; }
    public DateTime Time { get; set; }
    public LogType Type { get; set; }
    public string Message { get; set; } = null!;
    public string? Details { get; set; }
    public string? Source { get; set; }
    public int? ReceptionistId { get; set; }
    public int? GuestId { get; set; }
    public string? Username { get; set; }
    public string? HttpMethod { get; set; }
    public string? Path { get; set; }
    public int? StatusCode { get; set; }
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public string? Headers { get; set; }
    public string? RequestBody { get; set; }
    public long? DurationMs { get; set; }
    public string? ExceptionType { get; set; }
    public string? StackTrace { get; set; }
    public string? TraceId { get; set; }
    public string? SessionId { get; set; }
    public string? ExtraData { get; set; }
}