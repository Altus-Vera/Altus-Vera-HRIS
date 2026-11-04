namespace AltuVera.HRIS.Application.Common.Interfaces;

public interface IJwtTokenService
{
    string GenerateToken(string userId, string username, string email, IEnumerable<string> roles);
    bool ValidateToken(string token, out string userId);
}
