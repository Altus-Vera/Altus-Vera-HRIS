namespace AltuVera.HRIS.Application.Features.Auth.DTOs;

public record AuthResultDto(
    string Token,
    string Username,
    string Email,
    string[] Roles
);
