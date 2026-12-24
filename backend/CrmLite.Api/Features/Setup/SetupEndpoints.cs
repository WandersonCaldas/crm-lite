using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using CrmLite.Api.Features.Auth;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Setup;

/// <summary>O que as telas precisam saber antes do login.</summary>
public record SetupStatus(bool NeedsSetup, string? LogoVersion);

public record SetupInput(string? CompanyName, string? Name, string? Email, string? Password, bool LoadDemo);

/// <summary>Primeiro acesso: cria a empresa, o administrador e as etapas padrão do funil.</summary>
public static class SetupEndpoints
{
    public static void MapSetup(this IEndpointRouteBuilder api)
    {
        var group = api.MapGroup("/setup").AllowAnonymous().WithTags("Primeiro acesso");
        group.MapGet("", GetStatus);
        group.MapPost("", Run).RequireRateLimiting(SecuritySetup.AuthRateLimit);
    }

    private static async Task<SetupStatus> GetStatus(CrmDbContext db, CancellationToken ct) =>
        new(!await db.Users.AnyAsync(ct), await db.CompanyLogo.Select(l => l.Version).SingleOrDefaultAsync(ct));

    private static async Task<UserMe> Run(
        SetupInput input, CrmDbContext db, AppClock clock, PasswordService passwords, HttpContext context, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.LockAsync(AdvisoryLock.Setup, ct);

        if (await db.Users.AnyAsync(ct))
        {
            throw ApiException.Conflict("A configuração inicial já foi concluída.");
        }

        var validator = new Validator();
        var company = new CompanyProfile
        {
            Name = validator.Required("companyName", input.CompanyName, FieldLimits.Name),
        };
        var admin = new User
        {
            Name = validator.Required("name", input.Name, FieldLimits.Name),
            Email = validator.RequiredEmail("email", input.Email),
            Role = UserRole.Admin,
            LastLoginAt = clock.Now,
        };
        var password = validator.Password("password", input.Password);
        validator.ThrowIfInvalid();

        admin.PasswordHash = passwords.Hash(password);
        var stages = Stage.CreateDefaults();
        db.Add(company);
        db.Add(admin);
        db.AddRange(stages);

        if (input.LoadDemo)
        {
            new DemoData(clock, passwords, admin, stages).AddTo(db);
        }

        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);

        await context.SignInSessionAsync(admin, remember: false);
        return UserMe.From(admin, company.Name);
    }
}
