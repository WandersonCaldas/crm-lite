using CrmLite.Api.Common;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;

namespace CrmLite.Api.Features.Opportunities;

public static class OpportunityQueries
{
    public static IQueryable<Opportunity> OwnedBy(this IQueryable<Opportunity> opportunities, Guid? ownerId) =>
        ownerId is null ? opportunities : opportunities.Where(o => o.OwnerId == ownerId);

    public static IQueryable<Opportunity> OfKind(this IQueryable<Opportunity> opportunities, StageKind kind) =>
        opportunities.Where(o => o.Stage.Kind == kind);

    public static IQueryable<Opportunity> Search(this IQueryable<Opportunity> opportunities, string? search) =>
        SearchPattern.Contains(search) is not { } pattern
            ? opportunities
            : opportunities.Where(o =>
                CrmDbContext.Matches(o.Title, pattern)
                || CrmDbContext.Matches(o.Customer.Name, pattern)
                || CrmDbContext.Matches(o.Customer.TradeName, pattern));
}
