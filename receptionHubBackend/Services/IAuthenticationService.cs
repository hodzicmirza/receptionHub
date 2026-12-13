using receptionHubBackend.Controllers.Dtos;

namespace receptionHubBackend.Services
{
    public interface IAuthenticationService
    {
        Task<TokenDto?> AuthenticateAsync(LoginDto loginDto);
        Task<bool> ValidateTokenAsync(string token);
    }
}