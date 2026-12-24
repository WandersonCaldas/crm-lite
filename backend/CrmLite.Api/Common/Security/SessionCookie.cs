using System.Security.Claims;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Common.Security;

/// <summary>Sessão em cookie, conferida no banco a cada requisição para que possa ser revogada.</summary>
public static class SessionCookie
{
    private const string Scheme = CookieAuthenticationDefaults.AuthenticationScheme;
    private const string StampClaim = "security_stamp";
    private static readonly TimeSpan DefaultDuration = TimeSpan.FromHours(12);
    private static readonly TimeSpan RememberDuration = TimeSpan.FromDays(30);

    public static void AddSessionCookie(this IServiceCollection services) =>
        services.AddAuthentication(Scheme).AddCookie(options =>
        {
            options.Cookie.Name = "crmlite.session";
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = SameSiteMode.Strict;
            options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
            options.ExpireTimeSpan = DefaultDuration;
            options.SlidingExpiration = true;
            options.Events = new CookieAuthenticationEvents
            {
                OnValidatePrincipal = ValidateAsync,
                OnRedirectToLogin = context => SetStatus(context, StatusCodes.Status401Unauthorized),
                OnRedirectToAccessDenied = context => SetStatus(context, StatusCodes.Status403Forbidden),
            };
        });

    public static Task SignInSessionAsync(this HttpContext context, User user, bool remember)
    {
        var identity = new ClaimsIdentity(
            [
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Role, user.Role.ToString()),
                new Claim(StampClaim, user.SecurityStamp),
            ],
            Scheme);

        var properties = new AuthenticationProperties { IsPersistent = remember };
        if (remember)
        {
            // A renovação deslizante mantém a duração original do cookie.
            properties.IssuedUtc = DateTimeOffset.UtcNow;
            properties.ExpiresUtc = properties.IssuedUtc + RememberDuration;
        }

        context.RequestServices.GetRequiredService<TrustedDevice>().Remember(context, user);
        return context.SignInAsync(Scheme, new ClaimsPrincipal(identity), properties);
    }

    /// <summary>Emite um novo cookie para o usuário atual depois de suas sessões serem revogadas.</summary>
    public static async Task RenewSessionAsync(this HttpContext context, User user)
    {
        var current = await context.AuthenticateAsync(Scheme);
        await context.SignInSessionAsync(user, current.Properties?.IsPersistent ?? false);
    }

    private static async Task ValidateAsync(CookieValidatePrincipalContext context)
    {
        var principal = context.Principal!;
        var id = principal.GetId();
        var db = context.HttpContext.RequestServices.GetRequiredService<CrmDbContext>();

        var stamp = await db.Users
            .Where(u => u.Id == id && u.IsActive)
            .Select(u => u.SecurityStamp)
            .FirstOrDefaultAsync(context.HttpContext.RequestAborted);

        if (stamp is null || stamp != principal.FindFirstValue(StampClaim))
        {
            context.RejectPrincipal();
            await context.HttpContext.SignOutAsync(Scheme);
        }
    }

    private static Task SetStatus(RedirectContext<CookieAuthenticationOptions> context, int statusCode)
    {
        context.Response.StatusCode = statusCode;
        return Task.CompletedTask;
    }
}
