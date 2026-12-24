using System.Net;
using System.Text;
using CrmLite.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Tests;

public class ReportTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly TimeSpan Offset = TimeSpan.FromHours(-3);

    [Fact]
    public async Task Sales_report_matches_hand_checked_values()
    {
        var (sellerId, _, _) = await api.CreateSellerAsync();
        await api.WithDbAsync(async db =>
        {
            var admin = await db.Users.SingleAsync(u => u.Email == ApiFixture.AdminEmail);
            var stages = await db.Stages.ToDictionaryAsync(s => s.Kind == StageKind.Open ? s.Name : s.Kind.ToString());
            var alpha = new Customer { Name = "Alfa", OwnerId = admin.Id };
            var beta = new Customer { Name = "Beta", OwnerId = admin.Id };

            Opportunity Deal(Customer customer, string stage, decimal value, Guid ownerId, DateTimeOffset createdAt, DateTimeOffset? closedAt,
                LeadSource? source = null, string? lostReason = null) => new()
            {
                Title = "Negócio", Customer = customer, StageId = stages[stage].Id, Value = value, OwnerId = ownerId,
                CreatedAt = createdAt, ClosedAt = closedAt, StageChangedAt = closedAt ?? createdAt, Source = source, LostReason = lostReason,
            };
            static DateTimeOffset At(int month, int day, int hour = 12) => new DateTimeOffset(2024, month, day, hour, 0, 0, Offset).ToUniversalTime();

            db.AddRange(
                Deal(alpha, "Won", 1000, admin.Id, At(1, 1), At(1, 11), LeadSource.Google),
                // 31/01 às 23h no Brasil já é fevereiro em UTC, mas pertence a janeiro.
                Deal(alpha, "Won", 500, sellerId, At(1, 11, 23), At(1, 31, 23)),
                Deal(beta, "Won", 3000, admin.Id, At(3, 1), At(3, 31), LeadSource.Google),
                Deal(beta, "Lost", 800, admin.Id, At(1, 5), At(2, 10), lostReason: "Preço"),
                Deal(beta, "Lost", 200, admin.Id, At(1, 5), At(2, 12), lostReason: "preço"),
                Deal(beta, "Won", 9999, admin.Id, At(4, 1, 0), At(4, 1, 0)),
                Deal(beta, "Proposta", 700, admin.Id, At(2, 1), null),
                new Lead { Name = "L1", OwnerId = admin.Id, Source = LeadSource.Google, Status = LeadStatus.Converted, CreatedAt = At(2, 1) },
                new Lead { Name = "L2", OwnerId = admin.Id, Source = LeadSource.Event, CreatedAt = At(2, 2) });
            await db.SaveChangesAsync();
        });

        var report = await api.Admin.GetOkAsync("/api/reports/sales?from=2024-01-01&to=2024-03-31");
        Assert.Equal((4500m, 3), (report.Decimal("wonValue"), report.Int("wonCount")));
        Assert.Equal((1000m, 2), (report.Decimal("lostValue"), report.Int("lostCount")));
        Assert.Equal((6200m, 6), (report.Decimal("createdValue"), report.Int("createdCount")));
        Assert.Equal(0.6m, report.Decimal("winRate"));
        Assert.Equal(1500m, report.Decimal("averageTicket"));
        Assert.Equal(20m, report.Decimal("averageCycleDays")); // (10 + 20 + 30) / 3

        Assert.Equal(
            [("2024-01", 1500m, 2, 0), ("2024-02", 0m, 0, 2), ("2024-03", 3000m, 1, 0)],
            report.List("byMonth").Select(m => (m.Text("month")!, m.Decimal("wonValue"), m.Int("wonCount"), m.Int("lostCount"))));

        var owners = report.List("byOwner");
        Assert.Equal(2, owners.Count);
        Assert.Equal((4000m, 2, 2, 700m, 0.5m), (owners[0].Decimal("wonValue"), owners[0].Int("wonCount"),
            owners[0].Int("lostCount"), owners[0].Decimal("openValue"), owners[0].Decimal("winRate")));

        var google = report.List("bySource").Single(s => s.Text("source") == "Google");
        Assert.Equal((1, 1, 4000m), (google.Int("leads"), google.Int("converted"), google.Decimal("wonValue")));
        var reason = Assert.Single(report.List("lostReasons"));
        Assert.Equal((2, 1000m), (reason.Int("count"), reason.Decimal("value")));
        Assert.Equal(["Beta", "Alfa"], report.List("topCustomers").Select(c => c.GetProperty("customer").Text("name")));

        var filtered = await api.Admin.GetOkAsync($"/api/reports/sales?from=2024-01-01&to=2024-03-31&ownerId={sellerId}");
        Assert.Equal(500m, filtered.Decimal("wonValue"));

        var csv = Encoding.UTF8.GetString(await api.Admin.GetByteArrayAsync("/api/reports/sales/export?from=2024-01-01&to=2024-03-31"));
        Assert.Equal(6, csv.Split("\r\n", StringSplitOptions.RemoveEmptyEntries).Length);
        Assert.Contains("Negócio;Alfa;Vendedor;Ganha;500,00;;11/01/2024;31/01/2024;", csv);
    }

    [Theory]
    [InlineData("from=2024-01-01&to=2026-12-31")]
    [InlineData("from=2024-02-01&to=2024-01-01")]
    [InlineData("to=9999-12-31")]
    [InlineData("from=ontem")]
    public async Task Invalid_periods_are_rejected(string query) =>
        await api.Admin.GetAsync($"/api/reports/sales?{query}").ShouldFailAsync(HttpStatusCode.BadRequest);

    [Fact]
    public async Task Empty_period_has_null_rates()
    {
        var report = await api.Admin.GetOkAsync("/api/reports/sales?from=2010-01-01&to=2010-01-31");
        Assert.True(report.IsNull("winRate") && report.IsNull("averageTicket") && report.IsNull("averageCycleDays"));
        Assert.Single(report.List("byMonth"));
    }
}

public class DashboardTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task Dashboard_matches_hand_checked_values()
    {
        var customerId = (await api.Admin.PostOkAsync("/api/customers", new { type = "Company", name = "Cliente" })).Id();
        var stages = (await api.Admin.GetOkAsync("/api/stages")).EnumerateArray().ToDictionary(s => s.Text("name")!, s => s.Id());
        async Task<Guid> AddAsync(string title, string stage, decimal value, string? lostReason = null) =>
            (await api.Admin.PostOkAsync("/api/opportunities", new
            {
                title, customerId, stageId = stages[stage], value, lostReason, expectedCloseDate = title == "Grande" ? "2020-01-01" : null,
            })).Id();

        await AddAsync("Pequena", "Prospecção", 1000);   // 10% = 100
        await AddAsync("Grande", "Negociação", 2000);    // 75% = 1500
        var stale = await AddAsync("Parada", "Negociação", 400); // 75% = 300
        await AddAsync("Ganha 1", "Ganho", 600);
        await AddAsync("Ganha 2", "Ganho", 200);
        await AddAsync("Perdida", "Perdido", 50, "Preço");
        await api.Admin.PostOkAsync("/api/leads", new { name = "Lead" });
        await api.WithDbAsync(db => db.Opportunities.Where(o => o.Id == stale).ExecuteUpdateAsync(set => set
            .SetProperty(o => o.UpdatedAt, DateTimeOffset.UtcNow.AddDays(-20))
            .SetProperty(o => o.StageChangedAt, DateTimeOffset.UtcNow.AddDays(-20))));

        var dashboard = await api.Admin.GetOkAsync("/api/dashboard");
        Assert.Equal((3400m, 3), (dashboard.Decimal("openValue"), dashboard.Int("openCount")));
        Assert.Equal(1900m, dashboard.Decimal("weightedForecast"));
        Assert.Equal((800m, 2), (dashboard.Decimal("wonValueMonth"), dashboard.Int("wonCountMonth")));
        Assert.Equal(0m, dashboard.Decimal("wonValuePrevMonth"));
        Assert.Equal(0.6667m, dashboard.Decimal("conversionRate"));
        Assert.Equal(400m, dashboard.Decimal("averageTicket"));
        Assert.Equal((1, 0), (dashboard.Int("newLeadsMonth"), dashboard.Int("newLeadsPrevMonth")));
        Assert.Equal([1000m, 0m, 0m, 2400m], dashboard.List("funnel").Select(s => s.Decimal("value")));
        Assert.Equal(12, dashboard.List("wonByMonth").Count);
        Assert.Equal(800m, dashboard.List("wonByMonth")[^1].Decimal("value"));
        Assert.Equal("Grande", Assert.Single(dashboard.List("closingSoon")).Text("title"));

        var idle = Assert.Single(dashboard.List("stale"));
        Assert.Equal((stale, 20), (idle.Id(), idle.Int("daysIdle")));
        await api.Admin.PostOkAsync("/api/interactions", new { type = "Call", content = "Retomei", customerId = idle.GetProperty("customer").Id() });
        Assert.Empty((await api.Admin.GetOkAsync("/api/dashboard")).List("stale"));

        var (sellerId, _, _) = await api.CreateSellerAsync();
        var empty = await api.Admin.GetOkAsync($"/api/dashboard?ownerId={sellerId}");
        Assert.Equal(0m, empty.Decimal("openValue"));
        Assert.True(empty.IsNull("conversionRate") && empty.IsNull("averageTicket"));
    }
}
