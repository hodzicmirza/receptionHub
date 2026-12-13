using System.Security.Claims;
using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.IdentityModel.Tokens;
using receptionHubBackend.Data;
using receptionHubBackend.Localization;
using receptionHubBackend.Models;
using receptionHubBackend.Services;

namespace receptionHubBackend;

public class Program
{
    public static void Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

        // DATABASE
        var connectionString =
            builder.Configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "ConnectionStrings:DefaultConnection is not configured. Use user-secrets."
            );
        builder.Services.AddDbContext<ReceptionHubDbContext>(options =>
            options.UseNpgsql(connectionString, npgsql => npgsql.EnableRetryOnFailure(3))
        );

        // JWT
        var jwtKey =
            builder.Configuration["Jwt:Key"]
            ?? throw new InvalidOperationException(
                "Jwt:Key is not configured. Use user-secrets."
            );
        if (Encoding.UTF8.GetByteCount(jwtKey) < 32)
        {
            throw new InvalidOperationException("Jwt:Key must be at least 32 bytes (256 bits).");
        }

        builder
            .Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.MapInboundClaims = true;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
                    ValidateIssuer = true,
                    ValidIssuer = AuthenticationService.Issuer,
                    ValidateAudience = true,
                    ValidAudience = AuthenticationService.Audience,
                    ValidateLifetime = true,
                    RequireExpirationTime = true,
                    ClockSkew = TimeSpan.FromSeconds(30),
                };

                // A token stops being valid as soon as the user is deactivated or deleted,
                // or their role or password changes (security stamp).
                options.Events = new JwtBearerEvents
                {
                    OnTokenValidated = async context =>
                    {
                        var idClaim = context.Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                        var stampClaim = context.Principal?.FindFirst(AuthenticationService.StampClaim)?.Value;
                        var roleClaim = context.Principal?.FindFirst(ClaimTypes.Role)?.Value;
                        if (!int.TryParse(idClaim, out var userId))
                        {
                            context.Fail("Invalid token");
                            return;
                        }

                        var cache = context.HttpContext.RequestServices.GetRequiredService<IMemoryCache>();
                        var state = await cache.GetOrCreateAsync(
                            AuthenticationService.CacheKey(userId),
                            async entry =>
                            {
                                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(60);
                                var db = context.HttpContext.RequestServices.GetRequiredService<ReceptionHubDbContext>();
                                return await db
                                    .Receptionists.AsNoTracking()
                                    .Where(r => r.ReceptionistId == userId)
                                    .Select(r => new UserState(r.IsActive, r.Role.ToString(), r.PasswordHash))
                                    .FirstOrDefaultAsync();
                            }
                        );

                        if (
                            state == null
                            || !state.IsActive
                            || state.Role != roleClaim
                            || AuthenticationService.Stamp(state.PasswordHash) != stampClaim
                        )
                        {
                            context.Fail("The user account is no longer valid");
                        }
                    },
                };
            });

        builder.Services.AddAuthorization();

        // CORS - allowed origins can be overridden in configuration (Cors:Origins)
        var corsOrigins =
            builder.Configuration.GetSection("Cors:Origins").Get<string[]>()
            ?? new[] { "http://localhost:5173", "http://localhost:8080", "http://localhost:8081" };
        builder.Services.AddCors(options =>
        {
            options.AddPolicy(
                "ReactFrontend",
                policy =>
                    policy
                        .WithOrigins(corsOrigins)
                        .AllowAnyHeader()
                        .AllowAnyMethod()
                        .WithExposedHeaders("Content-Disposition")
            );
        });

        // SERVICES
        builder.Services.AddHttpContextAccessor();
        builder.Services.AddScoped<ILogService, LogService>();
        builder.Services.AddScoped<IAuthenticationService, AuthenticationService>();
        builder.Services.AddScoped<IArchiveService, ArchiveService>();
        builder.Services.AddScoped<IPdfService, PdfService>();
        builder.Services.AddScoped<IRoomStatusService, RoomStatusService>();

        // PASSWORD HASHER
        builder.Services.AddScoped<IPasswordHasher<Receptionist>, PasswordHasher<Receptionist>>();

        // AUTOMATIC ARCHIVING AND SYNC
        builder.Services.AddHostedService<ArchivingBackgroundService>();
        builder.Services.AddHostedService<BookingSyncBackgroundService>();
        builder.Services.AddHostedService<RoomStatusBackgroundService>();

        // CACHING
        builder.Services.AddMemoryCache();

        // RESPONSE COMPRESSION (JSON lists and PDFs get much smaller)
        builder.Services.AddResponseCompression(options =>
        {
            options.EnableForHttps = true;
            options.Providers.Add<BrotliCompressionProvider>();
            options.Providers.Add<GzipCompressionProvider>();
        });

        // Maximum request size (document images as base64) - 15 MB
        builder.WebHost.ConfigureKestrel(k => k.Limits.MaxRequestBodySize = 15 * 1024 * 1024);

        // RATE LIMITING - by IP address (the Host header can be spoofed)
        builder.Services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (ctx, token) =>
            {
                await ctx.HttpContext.Response.WriteAsJsonAsync(
                    new { message = Translator.Translate("Too many requests. Try again in a minute.", ctx.HttpContext) },
                    token
                );
            };

            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
                RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: httpContext.User.Identity?.IsAuthenticated == true
                        ? "u:" + httpContext.User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        : "ip:" + (httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown"),
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        AutoReplenishment = true,
                        PermitLimit = 300,
                        Window = TimeSpan.FromMinutes(1),
                    }
                )
            );

            // Phone document capture (anonymous, token in the URL) - limits guessing and upload spam
            options.AddPolicy(
                "document-capture",
                httpContext =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                        factory: _ => new FixedWindowRateLimiterOptions
                        {
                            AutoReplenishment = true,
                            PermitLimit = 30,
                            Window = TimeSpan.FromMinutes(1),
                        }
                    )
            );

            // Login - protection against brute-force attacks
            options.AddPolicy(
                "login",
                httpContext =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                        factory: _ => new FixedWindowRateLimiterOptions
                        {
                            AutoReplenishment = true,
                            PermitLimit = 10,
                            Window = TimeSpan.FromMinutes(1),
                        }
                    )
            );
        });

        // CONTROLLERS
        builder
            .Services.AddControllers(o => o.Filters.Add<TranslationFilter>())
            .AddJsonOptions(options =>
            {
                options.JsonSerializerOptions.ReferenceHandler = System
                    .Text
                    .Json
                    .Serialization
                    .ReferenceHandler
                    .IgnoreCycles;
            });

        var app = builder.Build();

        // Global handler - never return stack traces or exception messages to the client
        app.UseExceptionHandler(errorApp =>
            errorApp.Run(async context =>
            {
                context.Response.StatusCode = StatusCodes.Status500InternalServerError;
                await context.Response.WriteAsJsonAsync(
                    new { message = Translator.Translate("Something went wrong on the server", context) }
                );
            })
        );

        if (!app.Environment.IsDevelopment())
        {
            app.UseHsts();
            app.UseHttpsRedirection();
        }

        // Security headers
        app.Use(
            async (context, next) =>
            {
                var h = context.Response.Headers;
                h["X-Content-Type-Options"] = "nosniff";
                h["X-Frame-Options"] = "DENY";
                h["Referrer-Policy"] = "no-referrer";
                h["Cache-Control"] = "no-store";
                await next();
            }
        );

        app.UseResponseCompression();

        // CORS - must come before auth
        app.UseCors("ReactFrontend");

        app.UseAuthentication();

        // Rate limiting - after authentication so that per-user partitioning works
        app.UseRateLimiter();

        app.UseAuthorization();

        app.MapControllers();

        app.Run();
    }
}

public record UserState(bool IsActive, string Role, string PasswordHash);
