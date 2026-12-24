namespace CrmLite.Api.Domain;

public class User : AuditedEntity
{
    public required string Name { get; set; }

    /// <summary>Sempre em minúsculas; é o identificador de login.</summary>
    public required string Email { get; set; }

    public string? Phone { get; set; }
    public UserRole Role { get; set; }
    public bool IsActive { get; set; } = true;
    public string PasswordHash { get; set; } = "";

    /// <summary>Copiado para o cookie de sessão. Trocar o valor derruba todas as sessões do usuário.</summary>
    public string SecurityStamp { get; private set; } = NewStamp();

    public int FailedLoginCount { get; set; }
    public DateTimeOffset? LockoutEnd { get; set; }
    public DateTimeOffset? LastLoginAt { get; set; }

    public void RevokeSessions() => SecurityStamp = NewStamp();

    private static string NewStamp() => Guid.NewGuid().ToString("N");
}
