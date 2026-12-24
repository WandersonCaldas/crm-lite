using System.Security.Cryptography;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.DataProtection;

namespace CrmLite.Api.Common.Security;

/// <summary>
/// Marca o navegador em que o usuário já entrou. O bloqueio por tentativas não vale nele; assim,
/// quem erra a senha de propósito não consegue impedir o dono da conta de trabalhar. O limite de
/// tentativas por IP continua valendo.
/// </summary>
public class TrustedDevice(IDataProtectionProvider dataProtection)
{
    private const string CookieName = "crmlite.device";
    private static readonly TimeSpan Duration = TimeSpan.FromDays(180);

    private readonly ITimeLimitedDataProtector protector =
        dataProtection.CreateProtector("CrmLite.TrustedDevice").ToTimeLimitedDataProtector();

    public void Remember(HttpContext context, User user) =>
        context.Response.Cookies.Append(CookieName, protector.Protect(ValueFor(user), Duration), new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Strict,
            Secure = context.Request.IsHttps,
            Path = "/api/auth/login",
            MaxAge = Duration,
        });

    public bool IsTrusted(HttpContext context, User user)
    {
        if (context.Request.Cookies[CookieName] is not { } cookie)
        {
            return false;
        }

        try
        {
            return protector.Unprotect(cookie) == ValueFor(user);
        }
        catch (CryptographicException)
        {
            return false;
        }
    }

    // Com o carimbo de segurança, redefinir a senha também desfaz a confiança nos aparelhos.
    private static string ValueFor(User user) => $"{user.Id:N}:{user.SecurityStamp}";
}
