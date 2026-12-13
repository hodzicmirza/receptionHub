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
        public static readonly TimeSpan TokenLifetime = TimeSpan.FromHours(8);

        public static string CacheKey(int userId) => $"auth:user:{userId}";

        /// <summary>
        /// Short "security stamp" derived from the password hash - a password change invalidates all existing tokens.
        /// </summary>
        public static string Stamp(string passwordHash) =>
            Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(passwordHash)))[..16];

        private readonly ReceptionHubDbContext _db;
        private readonly IConfiguration _configuration;
        private readonly IPasswordHasher<Receptionist> _passwordHasher;
        private readonly IMemoryCache _cache;

        // Dummy hash - used when the user does not exist, so the response time does not reveal whether the user exists
        private static string? _dummyHash;

        public AuthenticationService(
            ReceptionHubDbContext db,
            IConfiguration configuration,
            IPasswordHasher<Receptionist> passwordHasher,
            IMemoryCache cache
        )
        {
            _db = db;
            _configuration = configuration;
            _passwordHasher = passwordHasher;
            _cache = cache;
        }

        private byte[] JwtKey =>
            Encoding.UTF8.GetBytes(
                _configuration["Jwt:Key"] ?? throw new InvalidOperationException("Jwt:Key is not configured")
            );

        public async Task<TokenDto?> AuthenticateAsync(LoginDto loginDto)
        {
            var username = loginDto.Username.Trim();
            var receptionist = await _db.Receptionists.FirstOrDefaultAsync(r =>
                r.Username == username && r.IsActive
            );

            if (receptionist == null)
            {
                _dummyHash ??= _passwordHasher.HashPassword(new Receptionist(), Guid.NewGuid().ToString());
                _passwordHasher.VerifyHashedPassword(new Receptionist(), _dummyHash, loginDto.Password);
                return null;
            }

            var result = _passwordHasher.VerifyHashedPassword(
                receptionist,
                receptionist.PasswordHash,
                loginDto.Password
            );

            if (result == PasswordVerificationResult.Failed)
            {
                return null;
            }

            // If the hash is old (weaker algorithm/fewer iterations) - upgrade it automatically
            if (result == PasswordVerificationResult.SuccessRehashNeeded)
            {
                receptionist.PasswordHash = _passwordHasher.HashPassword(receptionist, loginDto.Password);
                _cache.Remove(CacheKey(receptionist.ReceptionistId));
            }

            receptionist.LastLogin = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            var expiresAt = DateTime.UtcNow.Add(TokenLifetime);
            var token = GenerateToken(receptionist, expiresAt);

            return new TokenDto
            {
                Token = token,
                ExpiresAt = expiresAt,
                Type = "Bearer",
                ReceptionistId = receptionist.ReceptionistId,
                FirstName = receptionist.FirstName,
                LastName = receptionist.LastName,
                Username = receptionist.Username,
                Role = receptionist.Role.ToString(),
            };
        }

        public Task<bool> ValidateTokenAsync(string token)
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

        private string GenerateToken(Receptionist receptionist, DateTime expiresAt)
        {
            var tokenHandler = new JwtSecurityTokenHandler();

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(
                    new[]
                    {
                        new Claim(ClaimTypes.NameIdentifier, receptionist.ReceptionistId.ToString()),
                        new Claim(ClaimTypes.Name, receptionist.Username),
                        new Claim(ClaimTypes.GivenName, receptionist.FirstName),
                        new Claim(ClaimTypes.Surname, receptionist.LastName),
                        new Claim(ClaimTypes.Role, receptionist.Role.ToString()),
                        new Claim(StampClaim, Stamp(receptionist.PasswordHash)),
                        new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                    }
                ),
                Issuer = Issuer,
                Audience = Audience,
                Expires = expiresAt,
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
