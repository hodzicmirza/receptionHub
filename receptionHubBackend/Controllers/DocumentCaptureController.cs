using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Caching.Memory;

namespace receptionHubBackend.Controllers;

/// <summary>
/// Phone capture of a guest's ID document.
///
/// 1. The receptionist's desktop creates a session (authenticated) and shows its link as a QR code.
/// 2. The receptionist scans the QR code with a phone; the phone page takes a photo and uploads it
///    with the session token (no sign-in on the phone - the random, single-use token is the credential).
/// 3. The desktop polls the session and receives the image, which fills in the guest form.
///
/// Sessions live only in memory, expire after 10 minutes and are deleted once the desktop
/// has collected the image.
/// </summary>
[Route("api/[controller]")]
[ApiController]
public partial class DocumentCaptureController : ControllerBase
{
    private static readonly TimeSpan SessionLifetime = TimeSpan.FromMinutes(10);
    private const int MaxImageBytes = 6 * 1024 * 1024;
    private const string CacheKeyPrefix = "document-capture:";

    private readonly IMemoryCache _cache;
    private readonly IConfiguration _configuration;
    private readonly ILogger<DocumentCaptureController> _logger;

    public DocumentCaptureController(IMemoryCache cache, IConfiguration configuration, ILogger<DocumentCaptureController> logger)
    {
        _cache = cache;
        _configuration = configuration;
        _logger = logger;
    }

    private sealed class CaptureSession
    {
        public required int OwnerId { get; init; }
        public required DateTimeOffset ExpiresAt { get; init; }
        public string? Image { get; set; }
        public DateTimeOffset? UploadedAt { get; set; }
    }

    public record UploadDocumentDto(string? Image);

    private int CurrentUserId =>
        int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : 0;

    [GeneratedRegex("^[A-Za-z0-9_-]{43}$")]
    private static partial Regex TokenFormat();

    private CaptureSession? FindSession(string token) =>
        TokenFormat().IsMatch(token) && _cache.TryGetValue(CacheKeyPrefix + token, out CaptureSession? session)
            ? session
            : null;

    /// <summary>Creates a capture session for the signed-in receptionist.</summary>
    [Authorize]
    [HttpPost("session")]
    public IActionResult CreateSession()
    {
        var token = Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
        var expiresAt = DateTimeOffset.UtcNow.Add(SessionLifetime);
        _cache.Set(
            CacheKeyPrefix + token,
            new CaptureSession { OwnerId = CurrentUserId, ExpiresAt = expiresAt },
            new MemoryCacheEntryOptions { AbsoluteExpiration = expiresAt }
        );

        return Ok(new
        {
            token,
            expiresAt,
            // Where the phone should open the capture page. If this is not configured, the frontend
            // builds the link from its own address, or from lanAddress when it runs on localhost.
            publicBaseUrl = _configuration["DocumentCapture:PublicBaseUrl"]?.TrimEnd('/'),
            lanAddress = FindLanAddress(),
        });
    }

    /// <summary>Desktop: checks whether the phone has uploaded the image. Returns it once, then forgets the session.</summary>
    [Authorize]
    [HttpGet("session/{token}")]
    public IActionResult GetResult(string token)
    {
        var session = FindSession(token);
        if (session == null || session.OwnerId != CurrentUserId)
            return NotFound(new { message = "The capture link has expired. Create a new QR code." });

        lock (session)
        {
            if (session.Image == null)
                return Ok(new { status = "waiting", expiresAt = session.ExpiresAt });

            var image = session.Image;
            _cache.Remove(CacheKeyPrefix + token);
            return Ok(new { status = "done", image });
        }
    }

    /// <summary>Desktop: cancels a session (dialog closed).</summary>
    [Authorize]
    [HttpDelete("session/{token}")]
    public IActionResult CancelSession(string token)
    {
        var session = FindSession(token);
        if (session != null && session.OwnerId == CurrentUserId)
            _cache.Remove(CacheKeyPrefix + token);
        return NoContent();
    }

    /// <summary>Phone: checks that the link is still valid before opening the camera.</summary>
    [AllowAnonymous]
    [EnableRateLimiting("document-capture")]
    [HttpGet("{token}")]
    public IActionResult GetStatus(string token)
    {
        var session = FindSession(token);
        if (session == null)
            return NotFound(new { message = "The capture link has expired. Create a new QR code." });

        lock (session)
        {
            return Ok(new { status = session.Image == null ? "waiting" : "uploaded", expiresAt = session.ExpiresAt });
        }
    }

    /// <summary>Phone: uploads the photo (a data URL of a JPEG, PNG or WebP image).</summary>
    [AllowAnonymous]
    [EnableRateLimiting("document-capture")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    [HttpPost("{token}")]
    public IActionResult Upload(string token, [FromBody] UploadDocumentDto dto)
    {
        var session = FindSession(token);
        if (session == null)
            return NotFound(new { message = "The capture link has expired. Create a new QR code." });

        var (image, error) = ValidateImage(dto.Image);
        if (image == null)
            return BadRequest(new { message = error });

        lock (session)
        {
            if (session.Image != null)
                return Conflict(new { message = "A photo has already been sent with this link." });
            session.Image = image;
            session.UploadedAt = DateTimeOffset.UtcNow;
        }

        _logger.LogInformation("Document photo received for capture session of receptionist {ReceptionistId}", session.OwnerId);
        return Ok(new { message = "Photo sent. You can return to the computer." });
    }

    /// <summary>
    /// Accepts only real JPEG/PNG/WebP images (checked by their first bytes, not by the declared type)
    /// and returns a normalized data URL.
    /// </summary>
    private static (string? Image, string? Error) ValidateImage(string? dataUrl)
    {
        const string invalid = "The photo must be a JPEG, PNG or WebP image";
        if (string.IsNullOrWhiteSpace(dataUrl))
            return (null, invalid);

        var comma = dataUrl.IndexOf(',');
        if (!dataUrl.StartsWith("data:image/", StringComparison.Ordinal) || comma < 0
            || !dataUrl.AsSpan(0, comma).EndsWith(";base64", StringComparison.Ordinal))
            return (null, invalid);

        var base64 = dataUrl[(comma + 1)..];
        if (base64.Length > MaxImageBytes / 3 * 4 + 4)
            return (null, "The photo is too large (max 6 MB)");

        byte[] bytes;
        try
        {
            bytes = Convert.FromBase64String(base64);
        }
        catch (FormatException)
        {
            return (null, invalid);
        }

        var mime = DetectImageType(bytes);
        if (mime == null)
            return (null, invalid);

        return ($"data:{mime};base64,{Convert.ToBase64String(bytes)}", null);
    }

    private static string? DetectImageType(ReadOnlySpan<byte> b)
    {
        if (b.Length >= 3 && b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF)
            return "image/jpeg";
        if (b.Length >= 8 && b[..8].SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }))
            return "image/png";
        if (b.Length >= 12 && b[..4].SequenceEqual("RIFF"u8) && b[8..12].SequenceEqual("WEBP"u8))
            return "image/webp";
        return null;
    }

    /// <summary>The computer's private IPv4 address on the local network (for the phone link), if any.</summary>
    private static string? FindLanAddress()
    {
        try
        {
            return NetworkInterface
                .GetAllNetworkInterfaces()
                .Where(n => n.OperationalStatus == OperationalStatus.Up
                    && n.NetworkInterfaceType is not (NetworkInterfaceType.Loopback or NetworkInterfaceType.Tunnel))
                .OrderByDescending(n => n.GetIPProperties().GatewayAddresses.Count > 0)
                .SelectMany(n => n.GetIPProperties().UnicastAddresses)
                .Select(a => a.Address)
                .Where(a => a.AddressFamily == AddressFamily.InterNetwork && IsPrivate(a))
                .Select(a => a.ToString())
                .FirstOrDefault();
        }
        catch (NetworkInformationException)
        {
            return null;
        }
    }

    private static bool IsPrivate(IPAddress address)
    {
        var b = address.GetAddressBytes();
        return b[0] == 10
            || (b[0] == 172 && b[1] >= 16 && b[1] <= 31)
            || (b[0] == 192 && b[1] == 168);
    }

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
