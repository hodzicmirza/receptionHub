using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Data;
using receptionHubBackend.Models.DTOs;
using receptionHubBackend.Models.Enums;
using receptionHubBackend.Services;

namespace receptionHubBackend.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "Admin")] // ONLY ADMINS CAN SEE LOGS
public class LogController : ControllerBase
{
    private readonly ReceptionHubDbContext _db;
    private readonly ILogService _logService;

    public LogController(ReceptionHubDbContext db, ILogService logService)
    {
        _db = db;
        _logService = logService;
    }

    // ALL LOGS
    [HttpGet]
    public async Task<ActionResult<object>> GetLogs(
        [FromQuery] int page = 1,
        [FromQuery] int perPage = 50,
        [FromQuery] LogType? type = null,
        [FromQuery] DateTime? from = null,
        [FromQuery] DateTime? toDate = null,
        [FromQuery] int? receptionistId = null,
        [FromQuery] int? guestId = null,
        [FromQuery] int? statusCode = null)
    {
        try
        {
            var query = _db.Logs.AsQueryable();

            // FILTERING
            if (type.HasValue)
                query = query.Where(l => l.Type == type.Value);

            if (from.HasValue)
                query = query.Where(l => l.Time >= from.Value);

            if (toDate.HasValue)
                query = query.Where(l => l.Time <= toDate.Value);

            if (receptionistId.HasValue)
                query = query.Where(l => l.ReceptionistId == receptionistId.Value);

            if (guestId.HasValue)
                query = query.Where(l => l.GuestId == guestId.Value);

            if (statusCode.HasValue)
                query = query.Where(l => l.StatusCode == statusCode.Value);

            // TOTAL LOG COUNT
            var total = await query.CountAsync();

            // SORTING
            var logs = await query
                .OrderByDescending(l => l.Time) // Newest first
                .Skip((page - 1) * perPage)
                .Take(perPage)
                .Select(l => new LogDto
                {
                    Id = l.Id,
                    Time = l.Time,
                    Type = l.Type,
                    Message = l.Message,
                    Details = l.Details,
                    Source = l.Source,
                    ReceptionistId = l.ReceptionistId,
                    GuestId = l.GuestId,
                    Username = l.Username,
                    HttpMethod = l.HttpMethod,
                    Path = l.Path,
                    StatusCode = l.StatusCode,
                    IpAddress = l.IpAddress,
                    DurationMs = l.DurationMs,
                    ExceptionType = l.ExceptionType
                })
                .ToListAsync();

            await _logService.LogInfoAsync(
                $"Admin viewed logs (page {page}, {logs.Count} records)",
                "LogController"
            );

            return Ok(new
            {
                data = logs,
                total,
                page,
                perPage,
                totalPages = (int)Math.Ceiling(total / (double)perPage)
            });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync(
                "Error loading logs",
                ex,
                "LogController"
            );
            return StatusCode(500, new { message = "Could not load the logs" });
        }
    }

    // GET ONE LOG
    [HttpGet("{id}")]
    public async Task<ActionResult<LogDto>> GetLog(int id)
    {
        try
        {
            var log = await _db.Logs.FindAsync(id);

            if (log == null)
            {
                await _logService.LogWarningAsync(
                    $"Attempt to open a non-existent log ID: {id}",
                    "LogController"
                );
                return NotFound(new { message = "Log entry not found" });
            }

            var logDto = new LogDto
            {
                Id = log.Id,
                Time = log.Time,
                Type = log.Type,
                Message = log.Message,
                Details = log.Details,
                Source = log.Source,
                ReceptionistId = log.ReceptionistId,
                GuestId = log.GuestId,
                Username = log.Username,
                HttpMethod = log.HttpMethod,
                Path = log.Path,
                StatusCode = log.StatusCode,
                IpAddress = log.IpAddress,
                UserAgent = log.UserAgent,
                Headers = log.Headers,
                RequestBody = log.RequestBody,
                DurationMs = log.DurationMs,
                ExceptionType = log.ExceptionType,
                StackTrace = log.StackTrace,
                TraceId = log.TraceId,
                SessionId = log.SessionId,
                ExtraData = log.ExtraData
            };

            return Ok(logDto);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync(
                $"Error loading log ID: {id}",
                ex,
                "LogController"
            );
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    // LOGS FOR ONE RECEPTIONIST
    [HttpGet("receptionist/{receptionistId}")]
    public async Task<ActionResult<object>> LogsByReceptionist(
        int receptionistId,
        [FromQuery] int page = 1,
        [FromQuery] int perPage = 20)
    {
        try
        {
            var query = _db.Logs
                .Where(l => l.ReceptionistId == receptionistId);

            var total = await query.CountAsync();

            var logs = await query
                .OrderByDescending(l => l.Time)
                .Skip((page - 1) * perPage)
                .Take(perPage)
                .Select(l => new LogDto
                {
                    Id = l.Id,
                    Time = l.Time,
                    Type = l.Type,
                    Message = l.Message,
                    Path = l.Path,
                    StatusCode = l.StatusCode,
                    IpAddress = l.IpAddress
                })
                .ToListAsync();

            return Ok(new
            {
                data = logs,
                total,
                receptionistId
            });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync(
                $"Error loading logs for receptionist ID: {receptionistId}",
                ex,
                "LogController"
            );
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

}