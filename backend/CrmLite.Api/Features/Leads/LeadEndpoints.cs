using System.Security.Claims;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Leads;

using LeadPage = PagedResultWithCounts<LeadResponse, Dictionary<LeadStatus, int>>;

public static class LeadEndpoints
{
    public static void MapLeads(this IEndpointRouteBuilder api)
    {
        var group = api.MapGroup("/leads").WithTags("Leads");
        group.MapGet("", List);
        group.MapGet("/{id:guid}", Get);
        group.MapPost("", Create);
        group.MapPut("/{id:guid}", Update);
        group.MapDelete("/{id:guid}", Delete);
        group.MapPost("/{id:guid}/convert", LeadConversion.Convert);
    }

    public static ApiException NotFound() => ApiException.NotFound("Lead não encontrado.");

    private static async Task<LeadPage> List(
        [AsParameters] LeadFilter filter, int? page, int? pageSize, CrmDbContext db, CancellationToken ct)
    {
        var leads = ApplyFilter(db.Leads, filter);

        var found = await leads
            .GroupBy(l => l.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToDictionaryAsync(g => g.Status, g => g.Count, ct);
        var counts = Enum.GetValues<LeadStatus>().ToDictionary(s => s, s => found.GetValueOrDefault(s));

        if (filter.Status?.Value is { } status)
        {
            leads = leads.Where(l => l.Status == status);
        }

        var result = await leads
            .OrderByDescending(l => l.CreatedAt)
            .ThenBy(l => l.Id)
            .Select(LeadResponse.Projection)
            .ToPagedAsync(page, pageSize, ct);
        return result.WithCounts(counts);
    }

    private static async Task<LeadResponse> Get(Guid id, CrmDbContext db, CancellationToken ct) =>
        await db.Leads.Where(l => l.Id == id).Select(LeadResponse.Projection).FirstOrDefaultAsync(ct) ?? throw NotFound();

    private static async Task<Created<LeadResponse>> Create(
        LeadInput input, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var lead = new Lead { Name = "" };
        await ApplyAsync(lead, input, previousOwnerId: null, db, user, ct);

        db.Add(lead);
        await db.SaveChangesAsync(ct);
        return TypedResults.Created($"/api/leads/{lead.Id}", await Get(lead.Id, db, ct));
    }

    private static async Task<LeadResponse> Update(
        Guid id, LeadInput input, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var lead = await db.Leads.FirstOrDefaultAsync(l => l.Id == id, ct) ?? throw NotFound();
        await ApplyAsync(lead, input, lead.OwnerId, db, user, ct);

        await db.SaveChangesAsync(ct);
        return await Get(id, db, ct);
    }

    private static async Task<NoContent> Delete(Guid id, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var lead = await db.Leads.FirstOrDefaultAsync(l => l.Id == id, ct) ?? throw NotFound();
        user.EnsureCanDelete(lead.OwnerId);

        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        // O histórico que já pertence a um cliente permanece com ele.
        await db.Interactions.Where(i => i.LeadId == id && i.CustomerId == null).ExecuteDeleteAsync(ct);
        db.Remove(lead);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return TypedResults.NoContent();
    }

    private static async Task ApplyAsync(
        Lead lead, LeadInput input, Guid? previousOwnerId, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var validator = new Validator();
        var status = input.Status ?? lead.Status;
        if (status != lead.Status)
        {
            validator.Check(status != LeadStatus.Converted, "status", "Use a conversão para transformar o lead em cliente.");
            validator.Check(lead.Status != LeadStatus.Converted, "status", "Um lead convertido não muda de situação.");
        }

        lead.Status = status;
        lead.Name = validator.Required("name", input.Name, FieldLimits.Name);
        lead.Company = validator.Optional("company", input.Company, FieldLimits.Name);
        lead.Email = validator.Email("email", input.Email);
        lead.Phone = validator.Phone("phone", input.Phone);
        lead.Source = input.Source ?? LeadSource.Other;
        lead.EstimatedValue = validator.Money("estimatedValue", input.EstimatedValue);
        lead.Notes = validator.Optional("notes", input.Notes, FieldLimits.Notes);
        lead.OwnerId = await db.ResolveOwnerAsync(validator, input.OwnerId, user.GetId(), previousOwnerId, ct);
        validator.ThrowIfInvalid();
    }

    /// <summary>Aplica todos os filtros, menos o de situação, que não afeta as contagens.</summary>
    private static IQueryable<Lead> ApplyFilter(IQueryable<Lead> leads, LeadFilter filter)
    {
        if (filter.Source?.Value is { } source)
        {
            leads = leads.Where(l => l.Source == source);
        }

        if (filter.OwnerId is { } ownerId)
        {
            leads = leads.Where(l => l.OwnerId == ownerId);
        }

        if (SearchPattern.Contains(filter.Search) is { } pattern)
        {
            var code = SearchPattern.ContainsCode(filter.Search);
            leads = leads.Where(l =>
                CrmDbContext.Matches(l.Name, pattern)
                || CrmDbContext.Matches(l.Company, pattern)
                || CrmDbContext.Matches(l.Email, pattern)
                || CrmDbContext.Matches(l.Phone, code));
        }

        return leads;
    }
}
