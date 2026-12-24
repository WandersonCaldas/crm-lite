using System.Linq.Expressions;
using CrmLite.Api.Domain;

namespace CrmLite.Api.Features.Users;

public record UserResponse(
    Guid Id,
    string Name,
    string Email,
    string? Phone,
    UserRole Role,
    bool IsActive,
    DateTimeOffset? LastLoginAt,
    DateTimeOffset CreatedAt)
{
    public static readonly Expression<Func<User, UserResponse>> Projection = u =>
        new UserResponse(u.Id, u.Name, u.Email, u.Phone, u.Role, u.IsActive, u.LastLoginAt, u.CreatedAt);
}

public record CreateUserInput(string? Name, string? Email, string? Phone, UserRole? Role, string? Password);

public record UpdateUserInput(string? Name, string? Email, string? Phone, UserRole? Role, bool? IsActive);

public record ResetPasswordInput(string? NewPassword);
