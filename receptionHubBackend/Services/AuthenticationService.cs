using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.IdentityModel.Tokens;
using receptionHubBackend.Controllers.Dtos;
using receptionHubBackend.Data;
using receptionHubBackend.Models;

namespace receptionHubBackend.Services
{
    public class AuthenticationService : IAuthenticationService
    {
        public const string Issuer = "receptionHub";
        public const string Audience = "receptionHub-frontend";
        public const string StampClaim = "stamp";
        public static readonly TimeSpan TrajanjeTokena = TimeSpan.FromHours(8);

        public static string CacheKey(int userId) => $"auth:korisnik:{userId}";

        /// <summary>
        /// Kratki "security stamp" izveden iz hasha lozinke - promjena lozinke poništava sve postojeće tokene.
        /// </summary>
        public static string Stamp(string lozinkaHash) =>
            Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(lozinkaHash)))[..16];

        private readonly ReceptionHubDbContext _baza;
        private readonly IConfiguration _configuration;
        private readonly IPasswordHasher<Recepcioner> _passwordHasher;
        private readonly IMemoryCache _cache;

        // Lažni hash - koristi se kada korisnik ne postoji, da vrijeme odgovora ne otkriva postojanje korisnika
        private static string? _dummyHash;

        public AuthenticationService(
            ReceptionHubDbContext baza,
            IConfiguration configuration,
            IPasswordHasher<Recepcioner> passwordHasher,
            IMemoryCache cache
        )
        {
            _baza = baza;
            _configuration = configuration;
            _passwordHasher = passwordHasher;
            _cache = cache;
        }

        private byte[] JwtKey =>
            Encoding.UTF8.GetBytes(
                _configuration["Jwt:Key"] ?? throw new InvalidOperationException("JWT Key nije konfigurisan")
            );

        public async Task<TokenDto?> AutentifikujAsync(LoginDto loginDto)
        {
            var korisnickoIme = loginDto.KorisnickoIme.Trim();
            var recepcioner = await _baza.Recepcioneri.FirstOrDefaultAsync(r =>
                r.KorisnickoIme == korisnickoIme && r.Aktivan
            );

            if (recepcioner == null)
            {
                _dummyHash ??= _passwordHasher.HashPassword(new Recepcioner(), Guid.NewGuid().ToString());
                _passwordHasher.VerifyHashedPassword(new Recepcioner(), _dummyHash, loginDto.Lozinka);
                return null;
            }

            var result = _passwordHasher.VerifyHashedPassword(
                recepcioner,
                recepcioner.LozinkaHash,
                loginDto.Lozinka
            );

            if (result == PasswordVerificationResult.Failed)
            {
                return null;
            }

            // Ako je hash star (slabiji algoritam/manje iteracija) - automatski ga nadogradi
            if (result == PasswordVerificationResult.SuccessRehashNeeded)
            {
                recepcioner.LozinkaHash = _passwordHasher.HashPassword(recepcioner, loginDto.Lozinka);
                _cache.Remove(CacheKey(recepcioner.IdRecepcionera));
            }

            recepcioner.PosljednjiLogin = DateTime.UtcNow;
            await _baza.SaveChangesAsync();

            var istice = DateTime.UtcNow.Add(TrajanjeTokena);
            var token = GenerisiToken(recepcioner, istice);

            return new TokenDto
            {
                Token = token,
                Istice = istice,
                Tip = "Bearer",
                IdRecepcionera = recepcioner.IdRecepcionera,
                Ime = recepcioner.Ime,
                Prezime = recepcioner.Prezime,
                KorisnickoIme = recepcioner.KorisnickoIme,
                Pozicija = recepcioner.Pozicija.ToString(),
            };
        }

        public Task<bool> ValidirajTokenAsync(string token)
        {
            try
            {
                new JwtSecurityTokenHandler().ValidateToken(
                    token,
                    new TokenValidationParameters
                    {
                        ValidateIssuerSigningKey = true,
                        IssuerSigningKey = new SymmetricSecurityKey(JwtKey),
                        ValidIssuer = Issuer,
                        ValidAudience = Audience,
                        ClockSkew = TimeSpan.FromSeconds(30),
                    },
                    out _
                );
                return Task.FromResult(true);
            }
            catch
            {
                return Task.FromResult(false);
            }
        }

        private string GenerisiToken(Recepcioner recepcioner, DateTime istice)
        {
            var tokenHandler = new JwtSecurityTokenHandler();

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(
                    new[]
                    {
                        new Claim(ClaimTypes.NameIdentifier, recepcioner.IdRecepcionera.ToString()),
                        new Claim(ClaimTypes.Name, recepcioner.KorisnickoIme),
                        new Claim(ClaimTypes.GivenName, recepcioner.Ime),
                        new Claim(ClaimTypes.Surname, recepcioner.Prezime),
                        new Claim(ClaimTypes.Role, recepcioner.Pozicija.ToString()),
                        new Claim(StampClaim, Stamp(recepcioner.LozinkaHash)),
                        new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                    }
                ),
                Issuer = Issuer,
                Audience = Audience,
                Expires = istice,
                SigningCredentials = new SigningCredentials(
                    new SymmetricSecurityKey(JwtKey),
                    SecurityAlgorithms.HmacSha256Signature
                ),
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }
    }
}
