using CrmLite.Api.Common;
using CrmLite.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Search;

public enum SearchResultKind { Customer, Lead, Opportunity, Contact }

public record SearchResult(SearchResultKind Kind, Guid Id, string Title, string? Subtitle);

/// <summary>Busca global do topo da tela.</summary>
public static class SearchEndpoints
{
    private const int MinLength = 2;
    private const int MaxPerKind = 5;

    public static void MapSearch(this IEndpointRouteBuilder api) =>
        api.MapGet("/search", Search).WithTags("Busca");

    private static async Task<List<SearchResult>> Search(string? q, CrmDbContext db, CancellationToken ct)
    {
        if (q?.Trim().Length < MinLength || SearchPattern.Contains(q) is not { } pattern)
        {
            return [];
        }

        var code = SearchPattern.ContainsCode(q);

        var customers = await db.Customers
            .Where(c => CrmDbContext.Matches(c.Name, pattern)
                || CrmDbContext.Matches(c.TradeName, pattern)
                || CrmDbContext.Matches(c.Email, pattern)
                || CrmDbContext.Matches(c.Document, code)
                || CrmDbContext.Matches(c.Phone, code))
            .OrderBy(c => c.Name)
            .Take(MaxPerKind)
            .Select(c => new SearchResult(SearchResultKind.Customer, c.Id, c.Name, c.TradeName ?? c.City))
            .ToListAsync(ct);

        var leads = await db.Leads
            .Where(l => CrmDbContext.Matches(l.Name, pattern)
                || CrmDbContext.Matches(l.Company, pattern)
                || CrmDbContext.Matches(l.Email, pattern)
                || CrmDbContext.Matches(l.Phone, code))
            .OrderBy(l => l.Name)
            .Take(MaxPerKind)
            .Select(l => new SearchResult(SearchResultKind.Lead, l.Id, l.Name, l.Company))
            .ToListAsync(ct);

        var opportunities = await db.Opportunities
            .Where(o => CrmDbContext.Matches(o.Title, pattern))
            .OrderBy(o => o.Title)
            .Take(MaxPerKind)
            .Select(o => new SearchResult(SearchResultKind.Opportunity, o.Id, o.Title, o.Customer.Name))
            .ToListAsync(ct);

        var contacts = await db.Contacts
            .Where(c => CrmDbContext.Matches(c.Name, pattern)
                || CrmDbContext.Matches(c.Email, pattern)
                || CrmDbContext.Matches(c.Phone, code))
            .OrderBy(c => c.Name)
            .Take(MaxPerKind)
            .Select(c => new SearchResult(SearchResultKind.Contact, c.CustomerId, c.Name, c.Customer.Name))
            .ToListAsync(ct);

        return [.. customers, .. leads, .. opportunities, .. contacts];
    }
}
