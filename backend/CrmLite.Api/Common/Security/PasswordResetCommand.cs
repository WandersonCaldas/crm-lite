using System.Security.Cryptography;
using CrmLite.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Common.Security;

/// <summary>
/// Recuperação de acesso pelo servidor, para quando não há outro administrador que troque a senha:
/// <c>dotnet CrmLite.Api.dll redefinir-senha email</c>.
/// </summary>
public static class PasswordResetCommand
{
    private const string Name = "redefinir-senha";
    private const string Alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    public static bool Matches(string[] args) => args is [Name, ..];

    /// <summary>Devolve o código de saída do processo.</summary>
    public static async Task<int> RunAsync(IServiceProvider services, string[] args, TextWriter output)
    {
        if (args is not [_, var email])
        {
            await output.WriteLineAsync($"Uso: {Name} email");
            return 1;
        }

        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<CrmDbContext>();
        var normalized = email.Trim().ToLowerInvariant();
        var user = await db.Users.SingleOrDefaultAsync(u => u.Email == normalized && u.IsActive);
        if (user is null)
        {
            await output.WriteLineAsync("Nenhum usuário ativo com este e-mail.");
            return 1;
        }

        var password = RandomNumberGenerator.GetString(Alphabet, 16);
        user.PasswordHash = scope.ServiceProvider.GetRequiredService<PasswordService>().Hash(password);
        user.FailedLoginCount = 0;
        user.LockoutEnd = null;
        user.RevokeSessions();
        await db.SaveChangesAsync();

        await output.WriteLineAsync($"Senha temporária de {user.Name}: {password}");
        await output.WriteLineAsync("Entre com ela e troque em Configurações > Seu perfil.");
        return 0;
    }
}
