using System.Threading.RateLimiting;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;

namespace CrmLite.Api.Common.Security;

public static class SecuritySetup
{
    public const string AdminPolicy = "Admin";
    public const string AuthRateLimit = "auth";

    public static void AddSecurity(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSessionCookie();
        services.AddAuthorizationBuilder()
            .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build())
            .AddPolicy(AdminPolicy, policy => policy.RequireRole(nameof(UserRole.Admin)));

        services.Configure<PasswordHasherOptions>(options => options.IterationCount = 210_000);
        services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();
        services.AddSingleton<PasswordService>();
        services.AddSingleton<TrustedDevice>();

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(AuthRateLimit, context => RateLimitPartition.GetFixedWindowLimiter(
                ClientPartition.For(context.Connection.RemoteIpAddress),
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = configuration.GetValue("RateLimiting:AuthPermitsPerMinute", 20),
                    Window = TimeSpan.FromMinutes(1),
                }));
        });

        var dataProtection = services.AddDataProtection().SetApplicationName("CrmLite");
        if (configuration["DataProtection:KeysPath"] is { Length: > 0 } keysPath)
        {
            dataProtection.PersistKeysToFileSystem(new DirectoryInfo(keysPath));
        }
    }

    /// <summary>
    /// Exige o cabeçalho X-CRM em toda escrita. Formulários de outros sites não conseguem enviá-lo,
    /// o que complementa o SameSite do cookie contra CSRF.
    /// </summary>
    public static void UseCsrfHeader(this WebApplication app) => app.Use(async (context, next) =>
    {
        var request = context.Request;
        var isWrite = !HttpMethods.IsGet(request.Method)
            && !HttpMethods.IsHead(request.Method)
            && !HttpMethods.IsOptions(request.Method);

        if (isWrite && request.Path.StartsWithSegments("/api") && request.Headers["X-CRM"] != "1")
        {
            throw ApiException.BadRequest("O cabeçalho X-CRM é obrigatório.");
        }

        await next();
    });
}
