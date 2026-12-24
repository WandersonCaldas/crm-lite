using CrmLite.Api.Common;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using CrmLite.Api.Features.Appointments;
using CrmLite.Api.Features.Interactions;
using CrmLite.Api.Features.Opportunities;
using CrmLite.Api.Features.Tasks;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Dashboard;

public static class DashboardEndpoints
{
    private const int MonthsShown = 12;
    private const int ConversionWindowDays = 90;
    private const int StaleAfterDays = 14;
    private const int ClosingSoonDays = 15;

    public static void MapDashboard(this IEndpointRouteBuilder api) =>
        api.MapGet("/dashboard", Get).WithTags("Painel");

    private static async Task<DashboardResponse> Get(Guid? ownerId, CrmDbContext db, AppClock clock, CancellationToken ct)
    {
        var opportunities = db.Opportunities.OwnedBy(ownerId);
        var open = opportunities.OfKind(StageKind.Open);

        var funnel = await GetFunnelAsync(db, open, ct);
        var closed = await GetClosedAsync(opportunities, clock, ct);
        var wonByMonth = GetWonByMonth(closed, clock);

        var windowStart = clock.Now.AddDays(-ConversionWindowDays);
        var recentlyClosed = closed.Where(o => o.ClosedAt >= windowStart).ToList();
        var recentlyWon = recentlyClosed.Where(o => o.IsWon).ToList();

        var month = clock.CurrentMonth;

        return new DashboardResponse
        {
            OpenValue = funnel.Sum(s => s.Value),
            OpenCount = funnel.Sum(s => s.Count),
            WeightedForecast = Math.Round(funnel.Sum(s => s.Value * s.Probability) / 100, 2, MidpointRounding.AwayFromZero),
            WonValueMonth = wonByMonth[^1].Value,
            WonCountMonth = wonByMonth[^1].Count,
            WonValuePrevMonth = wonByMonth[^2].Value,
            ConversionRate = Ratios.Rate(recentlyWon.Count, recentlyClosed.Count),
            AverageTicket = Ratios.Average(recentlyWon.Sum(o => o.Value), recentlyWon.Count),
            NewLeadsMonth = await CountLeadsAsync(db, ownerId, month, clock, ct),
            NewLeadsPrevMonth = await CountLeadsAsync(db, ownerId, month.AddMonths(-1), clock, ct),
            Funnel = funnel.ConvertAll(s => new FunnelStage(s.Id, s.Name, s.Color, s.Count, s.Value)),
            WonByMonth = wonByMonth,
            Stale = await GetStaleAsync(open, clock, ct),
            ClosingSoon = await GetClosingSoonAsync(open, clock, ct),
            TodayTasks = await GetTodayTasksAsync(db, ownerId, clock, ct),
            TodayAppointments = await GetTodayAppointmentsAsync(db, ownerId, clock, ct),
            RecentInteractions = await GetRecentInteractionsAsync(db, ownerId, ct),
        };
    }

    private static Task<List<FunnelRow>> GetFunnelAsync(CrmDbContext db, IQueryable<Opportunity> open, CancellationToken ct) =>
        db.Stages
            .Where(s => s.Kind == StageKind.Open)
            .OrderBy(s => s.Position)
            .Select(s => new FunnelRow(
                s.Id,
                s.Name,
                s.Color,
                s.Probability,
                open.Count(o => o.StageId == s.Id),
                open.Where(o => o.StageId == s.Id).Sum(o => o.Value)))
            .ToListAsync(ct);

    private static Task<List<ClosedRow>> GetClosedAsync(IQueryable<Opportunity> opportunities, AppClock clock, CancellationToken ct)
    {
        var since = clock.StartOf(clock.CurrentMonth.AddMonths(1 - MonthsShown));
        return opportunities
            .Where(o => o.ClosedAt >= since)
            .Select(o => new ClosedRow(o.ClosedAt!.Value, o.Value, o.Stage.Kind == StageKind.Won))
            .ToListAsync(ct);
    }

    private static List<MonthTotal> GetWonByMonth(List<ClosedRow> closed, AppClock clock)
    {
        var byMonth = closed.Where(o => o.IsWon).ToLookup(o => AppClock.MonthKey(clock.ToLocalDate(o.ClosedAt)), o => o.Value);
        return Enumerable.Range(1 - MonthsShown, MonthsShown)
            .Select(offset => AppClock.MonthKey(clock.CurrentMonth.AddMonths(offset)))
            .Select(month => new MonthTotal(month, byMonth[month].Sum(), byMonth[month].Count()))
            .ToList();
    }

    private static Task<int> CountLeadsAsync(CrmDbContext db, Guid? ownerId, DateOnly month, AppClock clock, CancellationToken ct)
    {
        var start = clock.StartOf(month);
        var end = clock.StartOf(month.AddMonths(1));
        return db.Leads.CountAsync(l => l.CreatedAt >= start && l.CreatedAt < end && (ownerId == null || l.OwnerId == ownerId), ct);
    }

    /// <summary>
    /// Negócios sem novidade. Uma conversa na ficha do cliente também conta, desde que não seja sobre
    /// outra oportunidade dele.
    /// </summary>
    private static async Task<List<StaleOpportunity>> GetStaleAsync(IQueryable<Opportunity> open, AppClock clock, CancellationToken ct)
    {
        var now = clock.Now;
        var limit = now.AddDays(-StaleAfterDays);

        var rows = await open
            .Where(o => o.UpdatedAt <= limit && o.StageChangedAt <= limit)
            .Where(o => !o.Customer.Interactions.Any(i =>
                i.OccurredAt > limit && (i.OpportunityId == null || i.OpportunityId == o.Id)))
            .OrderByDescending(o => o.Value)
            .Take(5)
            .Select(o => new
            {
                o.Id,
                o.Title,
                Customer = new Ref(o.CustomerId, o.Customer.Name),
                o.Value,
                o.UpdatedAt,
                o.StageChangedAt,
                LastInteractionAt = o.Customer.Interactions
                    .Where(i => i.OpportunityId == null || i.OpportunityId == o.Id)
                    .Max(i => (DateTimeOffset?)i.OccurredAt),
            })
            .ToListAsync(ct);

        return rows.ConvertAll(o =>
        {
            var lastActivity = new[] { o.UpdatedAt, o.StageChangedAt, o.LastInteractionAt ?? o.UpdatedAt }.Max();
            return new StaleOpportunity(o.Id, o.Title, o.Customer, o.Value, (int)(now - lastActivity).TotalDays);
        });
    }

    private static Task<List<OpportunityResponse>> GetClosingSoonAsync(
        IQueryable<Opportunity> open, AppClock clock, CancellationToken ct)
    {
        var limit = clock.Today.AddDays(ClosingSoonDays);
        return open
            .Where(o => o.ExpectedCloseDate <= limit)
            .OrderBy(o => o.ExpectedCloseDate)
            .ThenByDescending(o => o.Value)
            .Take(5)
            .Select(OpportunityResponse.Projection)
            .ToListAsync(ct);
    }

    private static Task<List<TaskResponse>> GetTodayTasksAsync(
        CrmDbContext db, Guid? ownerId, AppClock clock, CancellationToken ct)
    {
        var today = clock.Today;
        return db.Tasks
            .Where(t => !t.IsDone && t.DueDate <= today && (ownerId == null || t.OwnerId == ownerId))
            .InListOrder()
            .Take(6)
            .Select(TaskResponse.Projection)
            .ToListAsync(ct);
    }

    private static Task<List<AppointmentResponse>> GetTodayAppointmentsAsync(
        CrmDbContext db, Guid? ownerId, AppClock clock, CancellationToken ct)
    {
        var start = clock.StartOf(clock.Today);
        var end = clock.StartOf(clock.Today.AddDays(1));
        return db.Appointments
            .Where(a => a.StartsAt < end && a.EndsAt > start && (ownerId == null || a.OwnerId == ownerId))
            .OrderBy(a => a.StartsAt)
            .Select(AppointmentResponse.Projection)
            .ToListAsync(ct);
    }

    private static Task<List<InteractionResponse>> GetRecentInteractionsAsync(CrmDbContext db, Guid? ownerId, CancellationToken ct) =>
        db.Interactions
            .Where(i => ownerId == null || i.UserId == ownerId)
            .OrderByDescending(i => i.OccurredAt)
            .ThenByDescending(i => i.Id)
            .Take(6)
            .Select(InteractionResponse.Projection)
            .ToListAsync(ct);

    private record FunnelRow(Guid Id, string Name, string Color, int Probability, int Count, decimal Value);

    private record ClosedRow(DateTimeOffset ClosedAt, decimal Value, bool IsWon);
}
