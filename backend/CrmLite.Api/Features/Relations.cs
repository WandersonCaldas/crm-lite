using System.Security.Claims;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features;

/// <summary>Vínculos de uma tarefa, compromisso ou interação.</summary>
public record Links(Guid? CustomerId, Guid? LeadId, Guid? OpportunityId);

/// <summary>Validação das relações recebidas nos corpos das requisições.</summary>
public static class Relations
{
    /// <summary>
    /// Define o responsável. Sem um informado, o registro novo fica com o usuário atual e o existente
    /// mantém o seu. Como o responsável pode excluir, só ele ou um administrador transfere o registro.
    /// Um responsável desativado só é aceito quando já era o do registro.
    /// </summary>
    public static async Task<Guid> ResolveOwnerAsync(
        this CrmDbContext db, Validator validator, Guid? requested, ClaimsPrincipal user, Guid? previousOwnerId, CancellationToken ct)
    {
        var currentUserId = user.GetId();
        var ownerId = requested ?? previousOwnerId ?? currentUserId;
        if (ownerId == previousOwnerId)
        {
            return ownerId;
        }

        validator.Check(
            previousOwnerId is null || previousOwnerId == currentUserId || user.IsAdmin(),
            "ownerId",
            "Só o responsável atual ou um administrador pode transferir este registro.");
        validator.Check(await db.Users.AnyAsync(u => u.Id == ownerId && u.IsActive, ct), "ownerId", "Escolha um responsável ativo.");
        return ownerId;
    }

    /// <summary>
    /// Confere os vínculos. A oportunidade define o cliente, assim como o lead já convertido, para
    /// que o histórico apareça completo na ficha do cliente.
    /// </summary>
    public static async Task<Links> ResolveLinksAsync(
        this CrmDbContext db, Validator validator, Guid? customerId, Guid? leadId, Guid? opportunityId, CancellationToken ct)
    {
        if (leadId is not null)
        {
            var lead = await db.Leads.Where(l => l.Id == leadId).Select(l => new { l.CustomerId }).FirstOrDefaultAsync(ct);
            validator.Check(lead is not null, "leadId", "Lead não encontrado.");
            customerId ??= lead?.CustomerId;
        }

        if (opportunityId is not null)
        {
            var opportunity = await db.Opportunities
                .Where(o => o.Id == opportunityId)
                .Select(o => new { o.CustomerId })
                .FirstOrDefaultAsync(ct);
            validator.Check(opportunity is not null, "opportunityId", "Oportunidade não encontrada.");
            customerId = opportunity?.CustomerId ?? customerId;
        }
        else if (customerId is not null)
        {
            var exists = await db.Customers.AnyAsync(c => c.Id == customerId, ct);
            validator.Check(exists, "customerId", "Cliente não encontrado.");
        }

        return new Links(customerId, leadId, opportunityId);
    }
}
