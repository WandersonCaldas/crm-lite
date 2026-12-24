using System.Security.Claims;
using CrmLite.Api.Domain;

namespace CrmLite.Api.Common.Security;

public static class CurrentUser
{
    public static Guid GetId(this ClaimsPrincipal principal) =>
        Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : Guid.Empty;

    public static bool IsAdmin(this ClaimsPrincipal principal) => principal.IsInRole(nameof(UserRole.Admin));

    /// <summary>Todos veem e editam tudo, mas só administradores e o responsável podem excluir.</summary>
    public static void EnsureCanDelete(this ClaimsPrincipal principal, Guid ownerId)
    {
        if (!principal.IsAdmin() && principal.GetId() != ownerId)
        {
            throw ApiException.Forbidden("Só o responsável ou um administrador pode excluir este registro.");
        }
    }
}
