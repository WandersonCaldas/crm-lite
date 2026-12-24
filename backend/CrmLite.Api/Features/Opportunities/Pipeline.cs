using CrmLite.Api.Common;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Opportunities;

/// <summary>
/// Posições e trocas de etapa no Kanban. Quem altera posições deve antes obter
/// <see cref="AdvisoryLock.Pipeline"/> dentro da transação.
/// </summary>
public static class Pipeline
{
    /// <summary>Tempo em que negócios ganhos e perdidos continuam visíveis no quadro.</summary>
    public static readonly TimeSpan ClosedVisibility = TimeSpan.FromDays(30);

    public static async Task<int> NextPositionAsync(this CrmDbContext db, Guid stageId, CancellationToken ct) =>
        (await db.Opportunities.Where(o => o.StageId == stageId).MaxAsync(o => (int?)o.Position, ct) ?? -1) + 1;

    /// <summary>Move para a etapa e registra a mudança no histórico.</summary>
    public static void ChangeStage(
        this CrmDbContext db, Opportunity opportunity, Stage target, string? lostReason, Guid userId, DateTimeOffset now)
    {
        var content = $"Etapa alterada de “{opportunity.Stage.Name}” para “{target.Name}”.";
        if (target.Kind == StageKind.Lost)
        {
            content += $" Motivo da perda: {lostReason}";
        }

        opportunity.EnterStage(target, lostReason, now);
        db.Add(new Interaction
        {
            Type = InteractionType.System,
            Content = content,
            OccurredAt = now,
            CreatedAt = now,
            OpportunityId = opportunity.Id,
            CustomerId = opportunity.CustomerId,
            UserId = userId,
        });
    }

    /// <summary>Coloca a oportunidade no índice pedido da sua coluna e renumera as demais.</summary>
    public static async Task PlaceAtAsync(this CrmDbContext db, Opportunity opportunity, int? index, DateTimeOffset now, CancellationToken ct)
    {
        // Fechados antigos não aparecem no quadro; ficam no fim para que o índice valha para os visíveis.
        var visibleSince = now - ClosedVisibility;
        var ids = await db.Opportunities
            .Where(o => o.StageId == opportunity.StageId && o.Id != opportunity.Id)
            .OrderBy(o => o.ClosedAt != null && o.ClosedAt < visibleSince)
            .ThenBy(o => o.Position)
            .ThenBy(o => o.Id)
            .Select(o => o.Id)
            .ToListAsync(ct);

        ids.Insert(Math.Clamp(index ?? ids.Count, 0, ids.Count), opportunity.Id);

        // SQL direto: renumera em um só comando e sem marcar as vizinhas como alteradas.
        await db.Database.ExecuteSqlAsync(
            $"""
            UPDATE "Opportunities" AS o
            SET "Position" = sequence.number - 1
            FROM unnest({ids.ToArray()}) WITH ORDINALITY AS sequence(id, number)
            WHERE o."Id" = sequence.id AND o."Position" <> sequence.number - 1
            """, ct);
    }

    public static string? LostReason(this Validator validator, Stage? stage, string? lostReason)
    {
        if (stage?.Kind != StageKind.Lost)
        {
            return null;
        }

        return validator.Required("lostReason", lostReason, FieldLimits.LostReason);
    }
}
