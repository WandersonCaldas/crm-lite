using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Users;

public static class UserEndpoints
{
    public static void MapUsers(this IEndpointRouteBuilder api)
    {
        var group = api.MapGroup("/users").WithTags("Usuários");
        group.MapGet("/options", GetOptions);

        var admin = group.MapGroup("").RequireAuthorization(SecuritySetup.AdminPolicy);
        admin.MapGet("", List);
        admin.MapPost("", Create);
        admin.MapPut("/{id:guid}", Update);
        admin.MapPost("/{id:guid}/password", ResetPassword);
    }

    public static async Task EnsureEmailIsFreeAsync(this CrmDbContext db, User user, CancellationToken ct)
    {
        if (await db.Users.AnyAsync(u => u.Email == user.Email && u.Id != user.Id, ct))
        {
            throw ApiException.Conflict("Já existe um usuário com este e-mail.", "email");
        }
    }

    private static Task<List<Ref>> GetOptions(CrmDbContext db, CancellationToken ct) =>
        db.Users.Where(u => u.IsActive).OrderBy(u => u.Name).Select(u => new Ref(u.Id, u.Name)).ToListAsync(ct);

    private static Task<List<UserResponse>> List(CrmDbContext db, CancellationToken ct) =>
        db.Users.OrderByDescending(u => u.IsActive).ThenBy(u => u.Name).Select(UserResponse.Projection).ToListAsync(ct);

    private static async Task<Created<UserResponse>> Create(
        CreateUserInput input, CrmDbContext db, PasswordService passwords, CancellationToken ct)
    {
        var validator = new Validator();
        var user = new User
        {
            Name = validator.Required("name", input.Name, FieldLimits.Name),
            Email = validator.RequiredEmail("email", input.Email),
            Phone = validator.Phone("phone", input.Phone),
            Role = validator.Required("role", input.Role),
        };
        var password = validator.Password("password", input.Password);
        validator.ThrowIfInvalid();
        await db.EnsureEmailIsFreeAsync(user, ct);

        user.PasswordHash = passwords.Hash(password);
        db.Add(user);
        await db.SaveChangesAsync(ct);

        return TypedResults.Created($"/api/users/{user.Id}", await GetResponseAsync(db, user.Id, ct));
    }

    private static async Task<UserResponse> Update(Guid id, UpdateUserInput input, CrmDbContext db, CancellationToken ct)
    {
        // A trava impede que dois administradores se rebaixem ao mesmo tempo e a conta fique sem nenhum.
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.LockAsync(AdvisoryLock.Users, ct);

        var user = await FindAsync(db, id, ct);
        var validator = new Validator();
        user.Name = validator.Required("name", input.Name, FieldLimits.Name);
        user.Email = validator.RequiredEmail("email", input.Email);
        user.Phone = validator.Phone("phone", input.Phone);
        var role = validator.Required("role", input.Role);
        validator.ThrowIfInvalid();
        await db.EnsureEmailIsFreeAsync(user, ct);

        var isActive = input.IsActive ?? user.IsActive;
        if (role != user.Role || isActive != user.IsActive)
        {
            var remainsAdmin = role == UserRole.Admin && isActive;
            if (!remainsAdmin && !await db.Users.AnyAsync(u => u.Id != id && u.IsActive && u.Role == UserRole.Admin, ct))
            {
                throw ApiException.Conflict("É preciso manter ao menos um administrador ativo.");
            }

            user.Role = role;
            user.IsActive = isActive;
            user.RevokeSessions();
        }

        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return await GetResponseAsync(db, id, ct);
    }

    private static async Task<NoContent> ResetPassword(
        Guid id, ResetPasswordInput input, CrmDbContext db, PasswordService passwords, CancellationToken ct)
    {
        var user = await FindAsync(db, id, ct);
        var validator = new Validator();
        var password = validator.Password("newPassword", input.NewPassword);
        validator.ThrowIfInvalid();

        user.PasswordHash = passwords.Hash(password);
        user.FailedLoginCount = 0;
        user.LockoutEnd = null;
        user.RevokeSessions();
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    private static async Task<User> FindAsync(CrmDbContext db, Guid id, CancellationToken ct) =>
        await db.Users.FirstOrDefaultAsync(u => u.Id == id, ct) ?? throw ApiException.NotFound("Usuário não encontrado.");

    private static Task<UserResponse> GetResponseAsync(CrmDbContext db, Guid id, CancellationToken ct) =>
        db.Users.Where(u => u.Id == id).Select(UserResponse.Projection).SingleAsync(ct);
}
