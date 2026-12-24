using CrmLite.Api.Common;
using CrmLite.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features;

/// <summary>Vínculos de uma tarefa, compromisso ou interação.</summary>
public record Links(Guid? CustomerId, Guid? LeadId, Guid? OpportunityId);

/// <summary>Validação das relações recebidas nos corpos das requisições.</summary>
public static class Relations
{
    /// <summary>
    /// Responsável informado ou, na falta dele, o usuário atual. Um responsável desativado só é
    /// aceito quando já era o do registro.
    /// </summary>
    public static async Task<Guid> ResolveOwnerAsync(
        this CrmDbContext db, Validator validator, Guid? requested, Guid currentUserId, Guid? previousOwnerId, CancellationToken ct)
    {
        if (requested is not { } ownerId || ownerId == currentUserId)
        {
            return currentUserId;
        }

        var exists = await db.Users.AnyAsync(u => u.Id == ownerId && (u.IsActive || u.Id == previousOwnerId), ct);
        validator.Check(exists, "ownerId", "Escolha um responsável ativo.");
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
