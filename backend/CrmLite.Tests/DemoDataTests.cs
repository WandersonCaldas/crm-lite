using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Options;

namespace CrmLite.Tests;

public class DemoFixture : ApiFixture
{
    protected override bool LoadDemo => true;
}

public class DemoDataTests(DemoFixture api) : IClassFixture<DemoFixture>
{
    [Fact]
    public async Task Demo_data_is_complete_and_consistent() => await api.WithDbAsync(async db =>
    {
        var now = DateTimeOffset.UtcNow;
        Assert.Equal(5, await db.Users.CountAsync());
        Assert.Equal(28, await db.Customers.CountAsync());
        Assert.Equal(35, await db.Leads.CountAsync());
        Assert.Equal(45, await db.Opportunities.CountAsync());

        Assert.All(await db.Customers.Select(c => c.Document!).ToListAsync(), d => Assert.True(BrazilianDocument.IsValid(d), d));
        Assert.All(await db.Interactions.Select(i => i.OccurredAt).ToListAsync(), d => Assert.True(d <= now));
        Assert.All(await db.Leads.Select(l => l.CreatedAt).ToListAsync(), d => Assert.True(d <= now));

        var opportunities = await db.Opportunities.Include(o => o.Stage).ToListAsync();
        Assert.All(opportunities, o =>
        {
            Assert.Equal(o.Stage.Kind != StageKind.Open, o.ClosedAt is not null);
            Assert.Equal(o.Stage.Kind == StageKind.Lost, o.LostReason is not null);
            Assert.True(o.CreatedAt <= (o.ClosedAt ?? now) && (o.ClosedAt ?? now) <= now);
        });
    });

    [Fact]
    public async Task Admin_dashboard_has_content()
    {
        var me = await api.Admin.GetOkAsync("/api/auth/me");
        var dashboard = await api.Admin.GetOkAsync($"/api/dashboard?ownerId={me.Id()}");

        Assert.All(dashboard.List("funnel"), stage => Assert.True(stage.Int("count") > 0));
        Assert.True(dashboard.Decimal("wonValueMonth") > 0);
        Assert.False(dashboard.IsNull("conversionRate"));
        Assert.All(["stale", "closingSoon", "todayTasks", "recentInteractions"], list => Assert.NotEmpty(dashboard.List(list)));
        Assert.True((await api.Admin.GetOkAsync("/api/notifications")).Int("count") > 0);
        Assert.All((await api.Admin.GetOkAsync("/api/dashboard")).List("wonByMonth"), month => Assert.True(month.Int("count") > 0));
    }
}

/// <summary>Os dados dependem do dia da instalação; gera um ano inteiro, sem banco, em horários variados.</summary>
public class DemoDataCalendarTests
{
    private static readonly IConfiguration Configuration = new ConfigurationBuilder().Build();
    private static readonly PasswordService Passwords =
        new(new PasswordHasher<User>(Options.Create(new PasswordHasherOptions { IterationCount = 1 })));

    [Fact]
    public void Demo_data_is_consistent_on_any_day()
    {
        var start = new DateTimeOffset(2027, 1, 1, 3, 1, 0, TimeSpan.Zero);
        for (var day = 0; day < 366; day++)
        {
            Check(start.AddDays(day).AddHours(day * 7 % 24));
        }

        // Primeiro minuto de cada mês.
        for (var month = 0; month < 12; month++)
        {
            Check(start.AddMonths(month));
        }
    }

    private static void Check(DateTimeOffset now)
    {
        var timeProvider = new FixedTimeProvider(now);
        var clock = new AppClock(timeProvider, Configuration);
        var admin = new User { Name = "Ana", Email = "ana@empresa.com.br", Role = UserRole.Admin };
        using var db = new CrmDbContext(new DbContextOptionsBuilder<CrmDbContext>().UseNpgsql().Options, timeProvider);
        new DemoData(clock, Passwords, admin, Stage.CreateDefaults()).AddTo(db);

        var opportunities = db.Opportunities.Local;
        Assert.All(opportunities, o =>
        {
            Assert.True(o.CreatedAt < (o.ClosedAt ?? now) && (o.ClosedAt ?? now) <= now, $"{now:O}: oportunidade fora de ordem");
            Assert.True(o.Customer.CreatedAt <= o.CreatedAt);
        });
        Assert.All(db.Interactions.Local, i => Assert.True(
            i.OccurredAt <= now && i.OccurredAt >= (i.Opportunity?.CreatedAt ?? i.Lead!.CreatedAt), $"{now:O}: interação fora de ordem"));
        Assert.All(db.Tasks.Local.Where(t => t.IsDone), t => Assert.True(t.CompletedAt <= now && t.CreatedAt < t.CompletedAt));

        var adminMonthWins = opportunities.Where(o =>
            o.Owner == admin && o.Stage.Kind == StageKind.Won && clock.ToLocalDate(o.ClosedAt!.Value) >= clock.CurrentMonth);
        Assert.NotEmpty(adminMonthWins);

        Assert.All(db.Appointments.Local, a =>
        {
            var local = clock.ToLocal(a.StartsAt);
            Assert.InRange(local.Hour, 9, 17);
            Assert.False(local.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday);
        });
        Assert.Equal(28, db.Customers.Local.Select(c => c.Document).Distinct().Count());
    }

    private class FixedTimeProvider(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }
}
