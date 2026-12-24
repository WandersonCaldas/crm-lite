using CrmLite.Api.Common;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using CrmLite.Api.Features.Opportunities;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Reports;

public static class ReportEndpoints
{
    private const int MaxRangeDays = 731;
    private const int MaxTopCustomers = 10;

    public static void MapReports(this IEndpointRouteBuilder api)
    {
        var group = api.MapGroup("/reports/sales").WithTags("Relatórios");
        group.MapGet("", GetSales);
        group.MapGet("/export", ExportSales);
    }

    private static async Task<SalesReport> GetSales(
        DateOnly? from, DateOnly? to, Guid? ownerId, CrmDbContext db, AppClock clock, CancellationToken ct)
    {
        var period = Period.Create(from, to, clock);
        var opportunities = db.Opportunities.OwnedBy(ownerId);

        var closed = await ClosedIn(period, opportunities)
            .Select(o => new ClosedRow(
                o.Stage.Kind == StageKind.Won,
                o.Value,
                o.CreatedAt,
                o.ClosedAt!.Value,
                o.Source ?? LeadSource.Other,
                o.LostReason,
                new Ref(o.OwnerId, o.Owner.Name),
                new Ref(o.CustomerId, o.Customer.Name)))
            .ToListAsync(ct);
        var won = closed.Where(o => o.IsWon).ToList();
        var lost = closed.Where(o => !o.IsWon).ToList();

        var created = await opportunities
            .Where(o => o.CreatedAt >= period.Start && o.CreatedAt < period.End)
            .GroupBy(_ => 1)
            .Select(g => new { Count = g.Count(), Value = g.Sum(o => o.Value) })
            .SingleOrDefaultAsync(ct);

        return new SalesReport
        {
            From = period.From,
            To = period.To,
            WonValue = won.Sum(o => o.Value),
            WonCount = won.Count,
            LostValue = lost.Sum(o => o.Value),
            LostCount = lost.Count,
            CreatedCount = created?.Count ?? 0,
            CreatedValue = created?.Value ?? 0,
            WinRate = Ratios.Rate(won.Count, closed.Count),
            AverageTicket = Ratios.Average(won.Sum(o => o.Value), won.Count),
            AverageCycleDays = won.Count == 0 ? null : Math.Round(won.Average(o => (o.ClosedAt - o.CreatedAt).TotalDays), 1),
            ByMonth = GroupByMonth(closed, period, clock),
            ByOwner = await GroupByOwnerAsync(closed, opportunities, ct),
            BySource = await GroupBySourceAsync(won, period, ownerId, db, ct),
            LostReasons = GroupByLostReason(lost),
            TopCustomers = won
                .GroupBy(o => o.Customer)
                .Select(g => new CustomerSales(g.Key, g.Sum(o => o.Value), g.Count()))
                .OrderByDescending(c => c.WonValue)
                .Take(MaxTopCustomers)
                .ToList(),
        };
    }

    private static async Task<IResult> ExportSales(
        DateOnly? from, DateOnly? to, Guid? ownerId, CrmDbContext db, AppClock clock, CancellationToken ct)
    {
        var period = Period.Create(from, to, clock);
        var csv = new CsvBuilder(
            "Oportunidade", "Cliente", "Responsável", "Resultado", "Valor", "Origem", "Criada em", "Fechada em", "Motivo da perda");

        var opportunities = ClosedIn(period, db.Opportunities.OwnedBy(ownerId))
            .OrderBy(o => o.ClosedAt)
            .Select(OpportunityResponse.Projection)
            .AsAsyncEnumerable();

        await foreach (var opportunity in opportunities.WithCancellation(ct))
        {
            csv.AddRow(
                opportunity.Title, opportunity.Customer.Name, opportunity.Owner.Name, Labels.Of(opportunity.Stage.Kind),
                opportunity.Value, Labels.Of(opportunity.Source), clock.ToLocalDate(opportunity.CreatedAt),
                clock.ToLocalDate(opportunity.ClosedAt!.Value), opportunity.LostReason);
        }

        return csv.ToFile($"vendas-{period.From:yyyy-MM-dd}-a-{period.To:yyyy-MM-dd}.csv");
    }

    private static IQueryable<Opportunity> ClosedIn(Period period, IQueryable<Opportunity> opportunities) =>
        opportunities.Where(o => o.ClosedAt >= period.Start && o.ClosedAt < period.End);

    private static List<MonthSales> GroupByMonth(List<ClosedRow> closed, Period period, AppClock clock)
    {
        var byMonth = closed.ToLookup(o => AppClock.MonthKey(clock.ToLocalDate(o.ClosedAt)));
        var months = new List<MonthSales>();

        for (var month = AppClock.FirstDayOfMonth(period.From); month <= period.To; month = month.AddMonths(1))
        {
            var key = AppClock.MonthKey(month);
            var won = byMonth[key].Where(o => o.IsWon).ToList();
            months.Add(new MonthSales(key, won.Sum(o => o.Value), won.Count, byMonth[key].Count(o => !o.IsWon)));
        }

        return months;
    }

    private static async Task<List<OwnerSales>> GroupByOwnerAsync(
        List<ClosedRow> closed, IQueryable<Opportunity> opportunities, CancellationToken ct)
    {
        var open = await opportunities
            .OfKind(StageKind.Open)
            .GroupBy(o => new { o.OwnerId, o.Owner.Name })
            .Select(g => new { g.Key.OwnerId, g.Key.Name, Value = g.Sum(o => o.Value) })
            .ToDictionaryAsync(g => new Ref(g.OwnerId, g.Name), g => g.Value, ct);
        var closedByOwner = closed.ToLookup(o => o.Owner);

        return closedByOwner.Select(g => g.Key)
            .Union(open.Keys)
            .Select(owner =>
            {
                var won = closedByOwner[owner].Where(o => o.IsWon).ToList();
                var total = closedByOwner[owner].Count();
                return new OwnerSales(
                    owner, won.Sum(o => o.Value), won.Count, total - won.Count, open.GetValueOrDefault(owner),
                    Ratios.Rate(won.Count, total));
            })
            .OrderByDescending(o => o.WonValue)
            .ThenBy(o => o.Owner.Name)
            .ToList();
    }

    private static async Task<List<SourceSales>> GroupBySourceAsync(
        List<ClosedRow> won, Period period, Guid? ownerId, CrmDbContext db, CancellationToken ct)
    {
        var leads = await db.Leads
            .Where(l => l.CreatedAt >= period.Start && l.CreatedAt < period.End && (ownerId == null || l.OwnerId == ownerId))
            .GroupBy(l => l.Source)
            .Select(g => new { Source = g.Key, Count = g.Count(), Converted = g.Count(l => l.Status == LeadStatus.Converted) })
            .ToDictionaryAsync(g => g.Source, ct);
        var wonBySource = won.ToLookup(o => o.Source, o => o.Value);

        return leads.Keys
            .Union(wonBySource.Select(g => g.Key))
            .Select(source =>
            {
                var group = leads.GetValueOrDefault(source);
                return new SourceSales(source, group?.Count ?? 0, group?.Converted ?? 0, wonBySource[source].Sum());
            })
            .OrderByDescending(s => s.WonValue)
            .ThenByDescending(s => s.Leads)
            .ToList();
    }

    private static List<LostReasonTotal> GroupByLostReason(List<ClosedRow> lost) => lost
        .GroupBy(o => o.LostReason ?? "Não informado", StringComparer.CurrentCultureIgnoreCase)
        .Select(g => new LostReasonTotal(g.Key, g.Count(), g.Sum(o => o.Value)))
        .OrderByDescending(r => r.Count)
        .ThenByDescending(r => r.Value)
        .ToList();

    private record ClosedRow(
        bool IsWon, decimal Value, DateTimeOffset CreatedAt, DateTimeOffset ClosedAt, LeadSource Source, string? LostReason, Ref Owner, Ref Customer);

    /// <summary>Período em datas locais, com os instantes de início (inclusivo) e fim (exclusivo).</summary>
    private record Period(DateOnly From, DateOnly To, DateTimeOffset Start, DateTimeOffset End)
    {
        private const int MinYear = 2000;
        private const int MaxYear = 2100;

        public static Period Create(DateOnly? from, DateOnly? to, AppClock clock)
        {
            var first = from ?? AppClock.FirstDayOfMonth(to ?? clock.Today);
            var last = to ?? clock.CurrentMonth.AddMonths(1).AddDays(-1);

            var isValid = first <= last
                && first.Year >= MinYear
                && last.Year <= MaxYear
                && last.DayNumber - first.DayNumber < MaxRangeDays;
            if (!isValid)
            {
                throw ApiException.BadRequest($"Informe um período válido de até {MaxRangeDays} dias.");
            }

            return new Period(first, last, clock.StartOf(first), clock.StartOf(last.AddDays(1)));
        }
    }
}
