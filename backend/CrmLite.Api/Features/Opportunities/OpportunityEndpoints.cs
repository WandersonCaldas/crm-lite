using System.Security.Claims;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Opportunities;

public static class OpportunityEndpoints
{
    public static void MapOpportunities(this IEndpointRouteBuilder api)
    {
        var group = api.MapGroup("/opportunities").WithTags("Oportunidades");
        group.MapGet("", List);
        group.MapGet("/board", GetBoard);
        group.MapGet("/{id:guid}", Get);
        group.MapPost("", Create);
        group.MapPut("/{id:guid}", Update);
        group.MapDelete("/{id:guid}", Delete);
        group.MapPost("/{id:guid}/move", Move);
    }

    private static Task<PagedResult<OpportunityResponse>> List(
        [AsParameters] OpportunityFilter filter, int? page, int? pageSize, CrmDbContext db, CancellationToken ct)
    {
        var opportunities = db.Opportunities.OwnedBy(filter.OwnerId).Search(filter.Search);

        if (filter.StageId is { } stageId)
        {
            opportunities = opportunities.Where(o => o.StageId == stageId);
        }

        if (filter.Kind?.Value is { } kind)
        {
            opportunities = opportunities.OfKind(kind);
        }

        if (filter.CustomerId is { } customerId)
        {
            opportunities = opportunities.Where(o => o.CustomerId == customerId);
        }

        return opportunities
            .OrderByDescending(o => o.CreatedAt)
            .ThenBy(o => o.Id)
            .Select(OpportunityResponse.Projection)
            .ToPagedAsync(page, pageSize, ct);
    }

    private static async Task<BoardResponse> GetBoard(
        string? search, Guid? ownerId, CrmDbContext db, AppClock clock, CancellationToken ct)
    {
        var closedSince = clock.Now - Pipeline.ClosedVisibility;
        var stages = await db.Stages.OrderBy(s => s.Position).AsNoTracking().ToListAsync(ct);
        var opportunities = await db.Opportunities
            .OwnedBy(ownerId)
            .Search(search)
            .Where(o => o.ClosedAt == null || o.ClosedAt >= closedSince)
            .OrderBy(o => o.Position)
            .ThenBy(o => o.Id)
            .Select(OpportunityResponse.Projection)
            .ToListAsync(ct);

        var byStage = opportunities.ToLookup(o => o.Stage.Id);
        return new BoardResponse(stages.ConvertAll(stage =>
        {
            var items = byStage[stage.Id].ToList();
            return new BoardColumn(
                stage.Id, stage.Name, stage.Color, stage.Probability, stage.Kind, stage.Position,
                items.Count, items.Sum(o => o.Value), items);
        }));
    }

    private static async Task<OpportunityResponse> Get(Guid id, CrmDbContext db, CancellationToken ct) =>
        await db.Opportunities.Where(o => o.Id == id).Select(OpportunityResponse.Projection).FirstOrDefaultAsync(ct)
            ?? throw NotFound();

    private static async Task<Created<OpportunityResponse>> Create(
        OpportunityInput input, CrmDbContext db, AppClock clock, ClaimsPrincipal user, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.LockAsync(AdvisoryLock.Pipeline, ct);

        var opportunity = new Opportunity { Title = "" };
        var (stage, lostReason) = await ApplyAsync(opportunity, input, previousOwnerId: null, db, user, ct);
        opportunity.EnterStage(stage, lostReason, clock.Now);
        opportunity.Position = await db.NextPositionAsync(stage.Id, ct);

        db.Add(opportunity);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return TypedResults.Created($"/api/opportunities/{opportunity.Id}", await Get(opportunity.Id, db, ct));
    }

    private static async Task<OpportunityResponse> Update(
        Guid id, OpportunityInput input, CrmDbContext db, AppClock clock, ClaimsPrincipal user, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.LockAsync(AdvisoryLock.Pipeline, ct);

        var opportunity = await FindAsync(db, id, ct);
        var previousCustomerId = opportunity.CustomerId;
        var (stage, lostReason) = await ApplyAsync(opportunity, input, opportunity.OwnerId, db, user, ct);

        if (stage.Id != opportunity.StageId)
        {
            opportunity.Position = await db.NextPositionAsync(stage.Id, ct);
            db.ChangeStage(opportunity, stage, lostReason, user.GetId(), clock.Now);
        }
        else
        {
            opportunity.LostReason = lostReason;
        }

        await db.SaveChangesAsync(ct);

        if (opportunity.CustomerId != previousCustomerId)
        {
            await MoveLinksToCustomerAsync(db, opportunity, ct);
        }

        await transaction.CommitAsync(ct);
        return await Get(id, db, ct);
    }

    private static async Task<NoContent> Delete(Guid id, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var opportunity = await FindAsync(db, id, ct);
        user.EnsureCanDelete(opportunity.OwnerId);

        db.Remove(opportunity);
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    private static async Task<OpportunityResponse> Move(
        Guid id, MoveOpportunityInput input, CrmDbContext db, AppClock clock, ClaimsPrincipal user, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.LockAsync(AdvisoryLock.Pipeline, ct);

        var opportunity = await FindAsync(db, id, ct);
        var stage = await db.Stages.FirstOrDefaultAsync(s => s.Id == input.StageId, ct);

        var validator = new Validator();
        validator.Check(stage is not null, "stageId", "Etapa não encontrada.");
        var changesStage = stage?.Id != opportunity.StageId;
        var lostReason = changesStage ? validator.LostReason(stage, input.LostReason) : null;
        validator.ThrowIfInvalid();

        if (changesStage)
        {
            db.ChangeStage(opportunity, stage!, lostReason, user.GetId(), clock.Now);
            await db.SaveChangesAsync(ct);
        }

        await db.PlaceAtAsync(opportunity, input.Index, clock.Now, ct);
        await transaction.CommitAsync(ct);
        return await Get(id, db, ct);
    }

    /// <summary>Preenche os campos comuns; a etapa e o motivo de perda ficam a cargo de quem chama.</summary>
    private static async Task<(Stage Stage, string? LostReason)> ApplyAsync(
        Opportunity opportunity, OpportunityInput input, Guid? previousOwnerId, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var validator = new Validator();
        opportunity.Title = validator.Required("title", input.Title, FieldLimits.Name);
        opportunity.Value = validator.Money("value", input.Value) ?? 0;
        opportunity.ExpectedCloseDate = input.ExpectedCloseDate;
        opportunity.Source = input.Source;
        opportunity.Notes = validator.Optional("notes", input.Notes, FieldLimits.Notes);
        opportunity.OwnerId = await db.ResolveOwnerAsync(validator, input.OwnerId, user.GetId(), previousOwnerId, ct);

        opportunity.CustomerId = validator.Required("customerId", input.CustomerId);
        if (input.CustomerId is { } customerId && !await db.Customers.AnyAsync(c => c.Id == customerId, ct))
        {
            validator.Add("customerId", "Cliente não encontrado.");
        }

        opportunity.ContactId = input.ContactId;
        if (input.ContactId is { } contactId
            && !await db.Contacts.AnyAsync(c => c.Id == contactId && c.CustomerId == input.CustomerId, ct))
        {
            validator.Add("contactId", "Escolha um contato do cliente.");
        }

        var stageId = validator.Required("stageId", input.StageId);
        var stage = await db.Stages.FirstOrDefaultAsync(s => s.Id == stageId, ct);
        validator.Check(input.StageId is null || stage is not null, "stageId", "Etapa não encontrada.");
        var lostReason = validator.LostReason(stage, input.LostReason);
        validator.ThrowIfInvalid();

        return (stage!, lostReason);
    }

    /// <summary>O que está ligado à oportunidade acompanha a troca de cliente.</summary>
    private static async Task MoveLinksToCustomerAsync(CrmDbContext db, Opportunity opportunity, CancellationToken ct)
    {
        await db.Interactions
            .Where(i => i.OpportunityId == opportunity.Id)
            .ExecuteUpdateAsync(set => set.SetProperty(i => i.CustomerId, opportunity.CustomerId), ct);
        await db.Tasks
            .Where(t => t.OpportunityId == opportunity.Id)
            .ExecuteUpdateAsync(set => set.SetProperty(t => t.CustomerId, opportunity.CustomerId), ct);
        await db.Appointments
            .Where(a => a.OpportunityId == opportunity.Id)
            .ExecuteUpdateAsync(set => set.SetProperty(a => a.CustomerId, opportunity.CustomerId), ct);
    }

    private static async Task<Opportunity> FindAsync(CrmDbContext db, Guid id, CancellationToken ct) =>
        await db.Opportunities.Include(o => o.Stage).FirstOrDefaultAsync(o => o.Id == id, ct) ?? throw NotFound();

    private static ApiException NotFound() => ApiException.NotFound("Oportunidade não encontrada.");
}
