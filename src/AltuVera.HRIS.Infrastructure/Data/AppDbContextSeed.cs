using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace AltuVera.HRIS.Infrastructure.Data;

public static class AppDbContextSeed
{
    private const string AdminRole     = "Admin";
    private const string HRRole        = "HR";
    private const string ManagerRole   = "Manager";
    private const string EmployeeRole  = "Employee";

    public static async Task SeedAsync(IServiceProvider services)
    {
        var roleManager = services.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = services.GetRequiredService<UserManager<IdentityUser>>();
        var logger      = services.GetRequiredService<ILogger<AppDbContext>>();

        // Seed roles
        foreach (var role in new[] { AdminRole, HRRole, ManagerRole, EmployeeRole })
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new IdentityRole(role));
                logger.LogInformation("Created role: {Role}", role);
            }
        }

        // Seed default admin
        const string adminUsername = "admin";
        const string adminEmail    = "admin@altusvera.com";
        const string adminPassword = "Admin@2026!";

        if (await userManager.FindByNameAsync(adminUsername) is null)
        {
            var admin = new IdentityUser
            {
                UserName       = adminUsername,
                Email          = adminEmail,
                EmailConfirmed = true
            };

            var result = await userManager.CreateAsync(admin, adminPassword);
            if (result.Succeeded)
            {
                await userManager.AddToRoleAsync(admin, AdminRole);
                logger.LogInformation("Default admin user created: {Username}", adminUsername);
            }
            else
            {
                logger.LogError("Failed to create admin: {Errors}",
                    string.Join(", ", result.Errors.Select(e => e.Description)));
            }
        }
    }
}
