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
using receptionHubBackend.Lokalizacija;
using receptionHubBackend.Models;
using receptionHubBackend.Services;

namespace receptionHubBackend;

public class Program
{
    public static void Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

        // BAZA
        var connectionString =
            builder.Configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "ConnectionStrings:DefaultConnection nije konfigurisan! Koristi user-secrets."
            );
        builder.Services.AddDbContext<ReceptionHubDbContext>(options =>
            options.UseNpgsql(connectionString, npgsql => npgsql.EnableRetryOnFailure(3))
        );

        // JWT
        var jwtKey =
            builder.Configuration["Jwt:Key"]
            ?? throw new InvalidOperationException(
                "JWT Key nije konfigurisan! Koristi user-secrets."
            );
        if (Encoding.UTF8.GetByteCount(jwtKey) < 32)
        {
            throw new InvalidOperationException("JWT Key mora imati najmanje 32 bajta (256 bita).");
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

                // Token prestaje važiti odmah kada se korisnik deaktivira, obriše,
                // promijeni mu se rola ili lozinka (security stamp).
                options.Events = new JwtBearerEvents
                {
                    OnTokenValidated = async context =>
                    {
                        var idClaim = context.Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                        var stampClaim = context.Principal?.FindFirst(AuthenticationService.StampClaim)?.Value;
                        var roleClaim = context.Principal?.FindFirst(ClaimTypes.Role)?.Value;
                        if (!int.TryParse(idClaim, out var userId))
                        {
                            context.Fail("Neispravan token");
                            return;
                        }

                        var cache = context.HttpContext.RequestServices.GetRequiredService<IMemoryCache>();
                        var stanje = await cache.GetOrCreateAsync(
                            AuthenticationService.CacheKey(userId),
                            async entry =>
                            {
                                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(60);
                                var db = context.HttpContext.RequestServices.GetRequiredService<ReceptionHubDbContext>();
                                return await db
                                    .Recepcioneri.AsNoTracking()
                                    .Where(r => r.IdRecepcionera == userId)
                                    .Select(r => new KorisnikStanje(r.Aktivan, r.Pozicija.ToString(), r.LozinkaHash))
                                    .FirstOrDefaultAsync();
                            }
                        );

                        if (
                            stanje == null
                            || !stanje.Aktivan
                            || stanje.Pozicija != roleClaim
                            || AuthenticationService.Stamp(stanje.LozinkaHash) != stampClaim
                        )
                        {
                            context.Fail("Korisnički račun više nije važeći");
                        }
                    },
                };
            });

        builder.Services.AddAuthorization();

        // CORS - dozvoljeni origin-i se mogu prepisati kroz konfiguraciju (Cors:Origins)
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

        // SERVISI
        builder.Services.AddHttpContextAccessor();
        builder.Services.AddScoped<ILogService, LogService>();
        builder.Services.AddScoped<IAuthenticationService, AuthenticationService>();
        builder.Services.AddScoped<IArhivaService, ArhivaService>();
        builder.Services.AddScoped<IPdfService, PdfService>();
        builder.Services.AddScoped<ISobaStatusService, SobaStatusService>();

        // PASSWORD HASHER
        builder.Services.AddScoped<IPasswordHasher<Recepcioner>, PasswordHasher<Recepcioner>>();

        // AUTOMATSKO ARHIVIRANJE I SINKRONIZACIJA
        builder.Services.AddHostedService<AutomatskoArhiviranjeService>();
        builder.Services.AddHostedService<BookingSyncBackgroundService>();
        builder.Services.AddHostedService<RoomStatusBackgroundService>();

        // KESIRANJE
        builder.Services.AddMemoryCache();

        // KOMPRESIJA ODGOVORA (JSON liste i PDF-ovi su znatno manji)
        builder.Services.AddResponseCompression(options =>
        {
            options.EnableForHttps = true;
            options.Providers.Add<BrotliCompressionProvider>();
            options.Providers.Add<GzipCompressionProvider>();
        });

        // Maksimalna veličina zahtjeva (slike dokumenata kao base64) - 15 MB
        builder.WebHost.ConfigureKestrel(k => k.Limits.MaxRequestBodySize = 15 * 1024 * 1024);

        // RATE LIMITING - po IP adresi (Host header se može lažirati)
        builder.Services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (ctx, token) =>
            {
                await ctx.HttpContext.Response.WriteAsJsonAsync(
                    new { poruka = Prevodilac.Prevedi("Previše zahtjeva. Pokušajte ponovo za minutu.", ctx.HttpContext) },
                    token
                );
            };

            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
                RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: httpContext.User.Identity?.IsAuthenticated == true
                        ? "u:" + httpContext.User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        : "ip:" + (httpContext.Connection.RemoteIpAddress?.ToString() ?? "nepoznato"),
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        AutoReplenishment = true,
                        PermitLimit = 300,
                        Window = TimeSpan.FromMinutes(1),
                    }
                )
            );

            // Login - zaštita od brute-force napada
            options.AddPolicy(
                "login",
                httpContext =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "nepoznato",
                        factory: _ => new FixedWindowRateLimiterOptions
                        {
                            AutoReplenishment = true,
                            PermitLimit = 10,
                            Window = TimeSpan.FromMinutes(1),
                        }
                    )
            );
        });

        // KONTROLERI
        builder
            .Services.AddControllers(o => o.Filters.Add<PrevodFilter>())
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

        // Globalni handler - nikad ne vraćaj stack trace / poruke izuzetaka klijentu
        app.UseExceptionHandler(errorApp =>
            errorApp.Run(async context =>
            {
                context.Response.StatusCode = StatusCodes.Status500InternalServerError;
                await context.Response.WriteAsJsonAsync(
                    new { poruka = Prevodilac.Prevedi("Došlo je do greške na serveru", context) }
                );
            })
        );

        if (!app.Environment.IsDevelopment())
        {
            app.UseHsts();
            app.UseHttpsRedirection();
        }

        // Sigurnosna zaglavlja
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

        // CORS - mora biti prije Auth
        app.UseCors("ReactFrontend");

        app.UseAuthentication();

        // Rate limiting - poslije autentifikacije da bi particija po korisniku radila
        app.UseRateLimiter();

        app.UseAuthorization();

        app.MapControllers();

        app.Run();
    }
}

public record KorisnikStanje(bool Aktivan, string Pozicija, string LozinkaHash);
