using AltuVera.HRIS.Application.Common.Interfaces;
using AltuVera.HRIS.Application.Features.Auth.DTOs;
using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Identity;

namespace AltuVera.HRIS.Application.Features.Auth.Commands;

public record LoginCommand(string Username, string Password) : IRequest<AuthResultDto>;

public sealed class LoginCommandValidator : AbstractValidator<LoginCommand>
{
    public LoginCommandValidator()
    {
        RuleFor(x => x.Username).NotEmpty();
        RuleFor(x => x.Password).NotEmpty();
    }
}

internal sealed class LoginCommandHandler(
    UserManager<IdentityUser> userManager,
    IJwtTokenService jwtTokenService)
    : IRequestHandler<LoginCommand, AuthResultDto>
{
    public async Task<AuthResultDto> Handle(LoginCommand request, CancellationToken cancellationToken)
    {
        var user = await userManager.FindByNameAsync(request.Username)
            ?? throw new UnauthorizedAccessException("Invalid username or password.");

        var isValid = await userManager.CheckPasswordAsync(user, request.Password);
        if (!isValid) throw new UnauthorizedAccessException("Invalid username or password.");

        var roles = await userManager.GetRolesAsync(user);
        var token = jwtTokenService.GenerateToken(user.Id, user.UserName!, user.Email!, roles);

        return new AuthResultDto(token, user.UserName!, user.Email!, [.. roles]);
    }
}
