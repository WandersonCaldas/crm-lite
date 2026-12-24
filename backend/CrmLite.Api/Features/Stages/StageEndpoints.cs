using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Stages;

public static class StageEndpoints
{
    public static void MapStages(this IEndpointRouteBuilder api)
    {
        var group = api.MapGroup("/stages").WithTags("Etapas do funil");
        group.MapGet("", List);

        var admin = group.MapGroup("").RequireAuthorization(SecuritySetup.AdminPolicy);
        admin.MapPost("", Create);
        admin.MapPut("/{id:guid}", Update);
        admin.MapDelete("/{id:guid}", Delete);
        admin.MapPost("/reorder", Reorder);
    }

    private static Task<List<StageResponse>> List(CrmDbContext db, CancellationToken ct) =>
        db.Stages
            .OrderBy(s => s.Position)
            .Select(s => new StageResponse(
                s.Id, s.Name, s.Color, s.Probability, s.Kind, s.Position, db.Opportunities.Count(o => o.StageId == s.Id)))
            .ToListAsync(ct);

    private static async Task<Created<StageResponse>> Create(StageInput input, CrmDbContext db, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.LockAsync(AdvisoryLock.Pipeline, ct);

        var stages = await db.Stages.ToListAsync(ct);
        var stage = new Stage { Name = "", Color = "", Position = stages.Count };
        Apply(stage, input);

        db.Add(stage);
        Renumber([.. stages, stage]);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);

        return TypedResults.Created($"/api/stages/{stage.Id}", await GetResponseAsync(db, stage.Id, ct));
    }

    private static async Task<StageResponse> Update(Guid id, StageInput input, CrmDbContext db, CancellationToken ct)
    {
        var stage = await FindAsync(db, id, ct);
        Apply(stage, input);
        await db.SaveChangesAsync(ct);
        return await GetResponseAsync(db, id, ct);
    }

    private static async Task<NoContent> Delete(Guid id, CrmDbContext db, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.LockAsync(AdvisoryLock.Pipeline, ct);

        var stage = await FindAsync(db, id, ct);
        if (stage.Kind != StageKind.Open)
        {
            throw ApiException.Conflict("As etapas de ganho e perda não podem ser excluídas.");
        }

        if (await db.Opportunities.AnyAsync(o => o.StageId == id, ct))
        {
            throw ApiException.Conflict("Mova as oportunidades desta etapa antes de excluí-la.");
        }

        var remaining = await db.Stages.Where(s => s.Id != id).ToListAsync(ct);
        if (remaining.All(s => s.Kind != StageKind.Open))
        {
            throw ApiException.Conflict("O funil precisa de ao menos uma etapa em aberto.");
        }

        db.Remove(stage);
        Renumber(remaining);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return TypedResults.NoContent();
    }

    private static async Task<List<StageResponse>> Reorder(ReorderStagesInput input, CrmDbContext db, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.LockAsync(AdvisoryLock.Pipeline, ct);

        var stages = await db.Stages.ToListAsync(ct);
        var open = stages.Where(s => s.Kind == StageKind.Open).ToList();
        var ids = input.Ids ?? [];

        var validator = new Validator();
        var isPermutation = ids.Count == open.Count && open.All(s => ids.Contains(s.Id));
        validator.Check(isPermutation, "ids", "Informe todas as etapas em aberto, uma única vez cada.");
        validator.ThrowIfInvalid();

        foreach (var stage in open)
        {
            stage.Position = ids.IndexOf(stage.Id);
        }

        Renumber(stages);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return await List(db, ct);
    }

    private static void Apply(Stage stage, StageInput input)
    {
        var validator = new Validator();
        stage.Name = validator.Required("name", input.Name, FieldLimits.StageName);
        stage.Color = validator.Required("color", input.Color, 20);
        validator.Check(Stage.Colors.Contains(stage.Color), "color", "Escolha uma das cores disponíveis.");

        // Ganho e perda têm probabilidade fixa (100% e 0%).
        if (stage.Kind == StageKind.Open)
        {
            stage.Probability = validator.Required("probability", input.Probability);
            validator.Check(stage.Probability is >= 0 and <= 100, "probability", "Informe um valor entre 0 e 100.");
        }

        validator.ThrowIfInvalid();
    }

    /// <summary>Numera em sequência: abertas na ordem atual, depois ganho e perda.</summary>
    private static void Renumber(IEnumerable<Stage> stages)
    {
        var position = 0;
        foreach (var stage in stages.OrderBy(s => s.Kind).ThenBy(s => s.Position))
        {
            stage.Position = position++;
        }
    }

    private static async Task<Stage> FindAsync(CrmDbContext db, Guid id, CancellationToken ct) =>
        await db.Stages.FirstOrDefaultAsync(s => s.Id == id, ct) ?? throw ApiException.NotFound("Etapa não encontrada.");

    private static async Task<StageResponse> GetResponseAsync(CrmDbContext db, Guid id, CancellationToken ct) =>
        (await List(db, ct)).Single(s => s.Id == id);
}
