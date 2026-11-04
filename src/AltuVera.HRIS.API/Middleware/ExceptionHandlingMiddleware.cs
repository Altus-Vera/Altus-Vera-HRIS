using System.Net;
using System.Text.Json;
using AltuVera.HRIS.Domain.Exceptions;
using FluentValidation;

namespace AltuVera.HRIS.API.Middleware;

internal sealed class ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unhandled exception: {Message}", ex.Message);
            await HandleExceptionAsync(context, ex);
        }
    }

    private static async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        var (statusCode, title, errors) = exception switch
        {
            ValidationException ve => (
                HttpStatusCode.BadRequest,
                "Validation failed",
                ve.Errors.Select(e => e.ErrorMessage).ToArray()),

            EntityNotFoundException => (
                HttpStatusCode.NotFound,
                "Resource not found",
                [exception.Message]),

            BusinessRuleViolationException => (
                HttpStatusCode.UnprocessableEntity,
                "Business rule violation",
                [exception.Message]),

            UnauthorizedAccessException => (
                HttpStatusCode.Unauthorized,
                "Unauthorized",
                [exception.Message]),

            _ => (
                HttpStatusCode.InternalServerError,
                "An unexpected error occurred",
                Array.Empty<string>())
        };

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)statusCode;

        var response = new { title, status = (int)statusCode, errors };
        await context.Response.WriteAsync(JsonSerializer.Serialize(response, JsonOptions));
    }
}
