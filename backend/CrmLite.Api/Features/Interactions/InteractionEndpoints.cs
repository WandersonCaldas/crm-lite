using System.Security.Claims;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Interactions;

public static class InteractionEndpoints
{
    // Folga para relógios levemente adiantados.
    private static readonly TimeSpan ClockTolerance = TimeSpan.FromHours(1);

    public static void MapInteractions(this IEndpointRouteBuilder api)
    {
        var group = api.MapGroup("/interactions").WithTags("Histórico");
        group.MapGet("", List);
        group.MapPost("", Create);
        group.MapPut("/{id:guid}", Update);
        group.MapDelete("/{id:guid}", Delete);
    }

    private static Task<PagedResult<InteractionResponse>> List(
        [AsParameters] InteractionFilter filter, int? page, int? pageSize, CrmDbContext db, CancellationToken ct)
    {
        IQueryable<Interaction> interactions = db.Interactions;

        // As interações de oportunidades sempre têm o cliente preenchido, então este filtro já as inclui.
        if (filter.CustomerId is { } customerId)
        {
            interactions = interactions.Where(i => i.CustomerId == customerId);
        }

        if (filter.LeadId is { } leadId)
        {
            interactions = interactions.Where(i => i.LeadId == leadId);
        }

        if (filter.OpportunityId is { } opportunityId)
        {
            interactions = interactions.Where(i => i.OpportunityId == opportunityId);
        }

        if (filter.Type?.Value is { } type)
        {
            interactions = interactions.Where(i => i.Type == type);
        }

        return interactions
            .OrderByDescending(i => i.OccurredAt)
            .ThenByDescending(i => i.Id)
            .Select(InteractionResponse.Projection)
            .ToPagedAsync(page, pageSize, ct);
    }

    private static async Task<Created<InteractionResponse>> Create(
        CreateInteractionInput input, CrmDbContext db, AppClock clock, ClaimsPrincipal user, CancellationToken ct)
    {
        var interaction = new Interaction { Content = "", UserId = user.GetId(), CreatedAt = clock.Now, OccurredAt = clock.Now };

        var validator = new Validator();
        Apply(interaction, input.Type, input.Content, input.OccurredAt, clock, validator);
        var links = await db.ResolveLinksAsync(validator, input.CustomerId, input.LeadId, input.OpportunityId, ct);
        validator.Check(
            links is not { CustomerId: null, LeadId: null, OpportunityId: null },
            "customerId", "Vincule a interação a um cliente, lead ou oportunidade.");
        validator.ThrowIfInvalid();

        interaction.CustomerId = links.CustomerId;
        interaction.LeadId = links.LeadId;
        interaction.OpportunityId = links.OpportunityId;
        db.Add(interaction);
        await db.SaveChangesAsync(ct);

        return TypedResults.Created($"/api/interactions/{interaction.Id}", await GetResponseAsync(db, interaction.Id, ct));
    }

    private static async Task<InteractionResponse> Update(
        Guid id, UpdateInteractionInput input, CrmDbContext db, AppClock clock, ClaimsPrincipal user, CancellationToken ct)
    {
        var interaction = await FindEditableAsync(db, id, user, ct);

        var validator = new Validator();
        Apply(interaction, input.Type, input.Content, input.OccurredAt, clock, validator);
        validator.ThrowIfInvalid();

        await db.SaveChangesAsync(ct);
        return await GetResponseAsync(db, id, ct);
    }

    private static async Task<NoContent> Delete(Guid id, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        db.Remove(await FindEditableAsync(db, id, user, ct));
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    private static void Apply(
        Interaction interaction, InteractionType? type, string? content, DateTimeOffset? occurredAt, AppClock clock, Validator validator)
    {
        interaction.Type = validator.Required("type", type);
        validator.Check(type != InteractionType.System, "type", "Este tipo é reservado ao sistema.");
        interaction.Content = validator.Required("content", content, FieldLimits.Notes);
        interaction.OccurredAt = occurredAt ?? interaction.OccurredAt;
        validator.Check(interaction.OccurredAt <= clock.Now + ClockTolerance, "occurredAt", "A data não pode estar no futuro.");
    }

    private static async Task<Interaction> FindEditableAsync(CrmDbContext db, Guid id, ClaimsPrincipal user, CancellationToken ct)
    {
        var interaction = await db.Interactions.FirstOrDefaultAsync(i => i.Id == id, ct)
            ?? throw ApiException.NotFound("Interação não encontrada.");

        if (interaction.Type == InteractionType.System)
        {
            throw ApiException.Conflict("Registros do sistema não podem ser alterados nem excluídos.");
        }

        if (!user.IsAdmin() && interaction.UserId != user.GetId())
        {
            throw ApiException.Forbidden("Só o autor ou um administrador pode alterar esta interação.");
        }

        return interaction;
    }

    private static Task<InteractionResponse> GetResponseAsync(CrmDbContext db, Guid id, CancellationToken ct) =>
        db.Interactions.Where(i => i.Id == id).Select(InteractionResponse.Projection).SingleAsync(ct);
}
