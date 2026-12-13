using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Models;

public class Log
{
    [Key]
    public int Id { get; set; }

    [Required]
    public DateTime Time { get; set; } = DateTime.UtcNow;

    [Required]
    public LogType Type { get; set; }

    [Required]
    [StringLength(1000)]
    public string Message { get; set; } = null!;

    [StringLength(4000)]
    public string? Details { get; set; }

    [StringLength(200)]
    public string? Source { get; set; } // Controller, service, middleware

    public int? ReceptionistId { get; set; }
    public int? GuestId { get; set; }

    [StringLength(100)]
    public string? Username { get; set; } // In case there is no ID

    [StringLength(10)]
    public string? HttpMethod { get; set; } // GET, POST, PUT, DELETE

    [StringLength(500)]
    public string? Path { get; set; }

    [Range(100, 599)]
    public int? StatusCode { get; set; }

    [StringLength(45)]
    public string? IpAddress { get; set; }

    [StringLength(500)]
    public string? UserAgent { get; set; }

    public string? Headers { get; set; } // JSON format
    public string? RequestBody { get; set; } // JSON format 

    public long? DurationMs { get; set; } // How long the request took

    public string? ExceptionType { get; set; }
    public string? StackTrace { get; set; }


    [StringLength(100)]
    public string? TraceId { get; set; } // Correlates several log entries

    [StringLength(100)]
    public string? SessionId { get; set; }

    public string? ExtraData { get; set; } 
    
}