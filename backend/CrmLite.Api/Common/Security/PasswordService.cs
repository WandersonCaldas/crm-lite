using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Identity;

namespace CrmLite.Api.Common.Security;

public class PasswordService
{
    // O hasher não usa os dados do usuário, apenas exige uma instância.
    private static readonly User HasherUser = new() { Name = "", Email = "" };

    private readonly IPasswordHasher<User> hasher;
    private readonly string decoyHash;

    public PasswordService(IPasswordHasher<User> hasher)
    {
        this.hasher = hasher;
        decoyHash = Hash(Guid.NewGuid().ToString());
    }

    public string Hash(string password) => hasher.HashPassword(HasherUser, password);

    /// <summary>
    /// Confere a senha. Sem usuário, compara com um hash qualquer para gastar o mesmo tempo e não
    /// revelar quais e-mails existem.
    /// </summary>
    public bool Verify(User? user, string? password)
    {
        if (password is null || password.Length > FieldLimits.Password)
        {
            return false;
        }

        var result = hasher.VerifyHashedPassword(HasherUser, user?.PasswordHash ?? decoyHash, password);
        return user is not null && result != PasswordVerificationResult.Failed;
    }
}
