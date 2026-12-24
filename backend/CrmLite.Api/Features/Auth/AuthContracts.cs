using CrmLite.Api.Domain;

namespace CrmLite.Api.Features.Auth;

public record UserMe(Guid Id, string Name, string Email, string? Phone, UserRole Role, string CompanyName)
{
    public static UserMe From(User user, string companyName) =>
        new(user.Id, user.Name, user.Email, user.Phone, user.Role, companyName);
}

public record LoginInput(string? Email, string? Password, bool Remember);

public record ProfileInput(string? Name, string? Email, string? Phone);

public record ChangePasswordInput(string? CurrentPassword, string? NewPassword);
