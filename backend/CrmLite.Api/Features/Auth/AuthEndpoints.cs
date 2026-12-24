using System.Diagnostics;
using System.Security.Claims;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using CrmLite.Api.Features.Users;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Auth;

public static class AuthEndpoints
{
    private const int MaxFailedLogins = 5;
    private static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);

    // Acima do custo de conferir a senha e registrar a falha, que só ocorre em contas existentes.
    private static readonly TimeSpan MinFailureTime = TimeSpan.FromMilliseconds(500);

    public static void MapAuth(this IEndpointRouteBuilder api)
    {
        var group = api.MapGroup("/auth").WithTags("Autenticação");
        group.MapPost("/login", Login).AllowAnonymous().RequireRateLimiting(SecuritySetup.AuthRateLimit);
        group.MapPost("/logout", (Delegate)Logout);
        group.MapGet("/me", GetMe);
        group.MapPut("/me", UpdateMe);
        group.MapPost("/password", ChangePassword).RequireRateLimiting(SecuritySetup.AuthRateLimit);
    }

    private static async Task<UserMe> Login(
        LoginInput input, CrmDbContext db, AppClock clock, PasswordService passwords, TrustedDevice device, HttpContext context, CancellationToken ct)
    {
        var started = Stopwatch.GetTimestamp();
        var email = (input.Email ?? "").Replace("\0", "").Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
        var passwordMatches = passwords.Verify(user, input.Password);
        var isLocked = user?.LockoutEnd > clock.Now;

        if (user is null || !user.IsActive || !passwordMatches || (isLocked && !device.IsTrusted(context, user)))
        {
            if (user is not null && !isLocked && !passwordMatches)
            {
                await RegisterFailureAsync(db, user.Id, clock.Now, ct);
            }

            // Mesma resposta e mesmo tempo em todos os casos, inclusive no bloqueio, para não confirmar que a conta existe.
            var remaining = MinFailureTime - Stopwatch.GetElapsedTime(started);
            if (remaining > TimeSpan.Zero)
            {
                await Task.Delay(remaining, ct);
            }

            throw new ApiException(StatusCodes.Status401Unauthorized, "E-mail ou senha inválidos.");
        }

        user.FailedLoginCount = 0;
        user.LockoutEnd = null;
        user.LastLoginAt = clock.Now;
        await db.SaveChangesAsync(ct);

        await context.SignInSessionAsync(user, input.Remember);
        return await ToMeAsync(db, user, ct);
    }

    // Atualização direta no banco para que tentativas simultâneas sejam todas contadas.
    private static Task RegisterFailureAsync(CrmDbContext db, Guid userId, DateTimeOffset now, CancellationToken ct)
    {
        var lockoutEnd = now + LockoutDuration;
        return db.Users.Where(u => u.Id == userId).ExecuteUpdateAsync(user => user
            .SetProperty(u => u.FailedLoginCount, u => u.LockoutEnd != null && u.LockoutEnd <= now ? 1 : u.FailedLoginCount + 1)
            .SetProperty(u => u.LockoutEnd, u =>
                u.LockoutEnd != null && u.LockoutEnd <= now ? null
                : u.FailedLoginCount + 1 >= MaxFailedLogins ? lockoutEnd
                : u.LockoutEnd), ct);
    }

    private static async Task<NoContent> Logout(HttpContext context)
    {
        await context.SignOutAsync();
        return TypedResults.NoContent();
    }

    private static async Task<UserMe> GetMe(CrmDbContext db, ClaimsPrincipal principal, CancellationToken ct) =>
        await ToMeAsync(db, await FindCurrentAsync(db, principal, ct), ct);

    private static async Task<UserMe> UpdateMe(ProfileInput input, CrmDbContext db, ClaimsPrincipal principal, CancellationToken ct)
    {
        var user = await FindCurrentAsync(db, principal, ct);

        var validator = new Validator();
        user.Name = validator.Required("name", input.Name, FieldLimits.Name);
        user.Email = validator.RequiredEmail("email", input.Email);
        user.Phone = validator.Phone("phone", input.Phone);
        validator.ThrowIfInvalid();
        await db.EnsureEmailIsFreeAsync(user, ct);

        await db.SaveChangesAsync(ct);
        return await ToMeAsync(db, user, ct);
    }

    private static async Task<NoContent> ChangePassword(
        ChangePasswordInput input, CrmDbContext db, PasswordService passwords, HttpContext context, CancellationToken ct)
    {
        var user = await FindCurrentAsync(db, context.User, ct);

        var validator = new Validator();
        validator.Check(passwords.Verify(user, input.CurrentPassword), "currentPassword", "A senha atual não confere.");
        var newPassword = validator.Password("newPassword", input.NewPassword);
        validator.ThrowIfInvalid();

        user.PasswordHash = passwords.Hash(newPassword);
        user.RevokeSessions();
        await db.SaveChangesAsync(ct);

        await context.RenewSessionAsync(user);
        return TypedResults.NoContent();
    }

    private static Task<User> FindCurrentAsync(CrmDbContext db, ClaimsPrincipal principal, CancellationToken ct)
    {
        var id = principal.GetId();
        return db.Users.SingleAsync(u => u.Id == id, ct);
    }

    private static async Task<UserMe> ToMeAsync(CrmDbContext db, User user, CancellationToken ct) =>
        UserMe.From(user, await db.Company.Select(c => c.Name).SingleAsync(ct));
}
