using System.Net;
using System.Net.Http.Json;

namespace CrmLite.Tests;

public class AgendaTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly TimeZoneInfo TimeZone = TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo");
    private static DateOnly Today => DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow, TimeZone).DateTime);

    [Fact]
    public async Task Task_views_counts_and_order()
    {
        var (_, _, user) = await api.CreateSellerAsync();
        var ownerId = (await user.GetOkAsync("/api/auth/me")).Id();

        async Task<Guid> AddAsync(string title, int? days, string priority = "Normal") => (await user.PostOkAsync("/api/tasks",
            new { title, priority, dueDate = days is null ? null : Today.AddDays(days.Value).ToString("yyyy-MM-dd") })).Id();

        await AddAsync("Sem prazo", null);
        await AddAsync("Futura", 3);
        await AddAsync("Hoje baixa", 0, "Low");
        await AddAsync("Hoje alta", 0, "High");
        await AddAsync("Atrasada", -2);
        var done = await AddAsync("Feita", -1);

        var toggled = await user.PostOkAsync($"/api/tasks/{done}/toggle", new { isDone = true });
        Assert.False(toggled.IsNull("completedAt"));

        var open = await user.GetOkAsync($"/api/tasks?view=open&ownerId={ownerId}");
        Assert.Equal(["Atrasada", "Hoje alta", "Hoje baixa", "Futura", "Sem prazo"], open.List("items").Select(t => t.Text("title")));

        foreach (var (view, expected) in new[] { ("today", 2), ("overdue", 1), ("upcoming", 1), ("done", 1) })
        {
            var page = await user.GetOkAsync($"/api/tasks?view={view}&ownerId={ownerId}");
            Assert.Equal(expected, page.Int("total"));
            var counts = page.GetProperty("counts");
            Assert.Equal((5, 2, 1, 1), (counts.Int("open"), counts.Int("today"), counts.Int("overdue"), counts.Int("upcoming")));
        }

        var reopened = await user.PostOkAsync($"/api/tasks/{done}/toggle", new { isDone = false });
        Assert.True(reopened.IsNull("completedAt"));
    }

    [Fact]
    public async Task Notifications_show_each_task_once()
    {
        var (_, _, user) = await api.CreateSellerAsync();
        var now = DateTimeOffset.UtcNow;
        var past = now.AddMinutes(-5).ToOffset(TimeSpan.FromHours(-3));

        await user.PostOkAsync("/api/tasks", new { title = "Atrasada", dueDate = Today.AddDays(-1), remindAt = past });
        await user.PostOkAsync("/api/tasks", new { title = "Lembrete", dueDate = Today.AddDays(5), remindAt = past });
        await user.PostOkAsync("/api/tasks", new { title = "Hoje", dueDate = Today });
        await user.PostOkAsync("/api/tasks", new { title = "Depois", dueDate = Today.AddDays(1) });
        await user.PostOkAsync("/api/appointments", new { title = "Reunião", startsAt = now.AddHours(2), endsAt = now.AddHours(3) });
        await user.PostOkAsync("/api/appointments", new { title = "Longe", startsAt = now.AddHours(30), endsAt = now.AddHours(31) });

        var notifications = await user.GetOkAsync("/api/notifications");
        Assert.Equal(4, notifications.Int("count"));
        Assert.Equal(["TaskOverdue", "TaskReminder", "TaskToday", "Appointment"], notifications.List("items").Select(n => n.Text("kind")));
    }

    [Fact]
    public async Task Appointments_are_listed_by_overlap_and_validated()
    {
        var day = new DateTimeOffset(2030, 5, 10, 0, 0, 0, TimeSpan.FromHours(-3));
        await api.Admin.PostOkAsync("/api/appointments", new { title = "Vira a noite", startsAt = day.AddHours(-1), endsAt = day.AddHours(1) });
        await api.Admin.PostOkAsync("/api/appointments", new { title = "No dia", startsAt = day.AddHours(10), endsAt = day.AddHours(11) });
        await api.Admin.PostOkAsync("/api/appointments", new { title = "Dia seguinte", startsAt = day.AddDays(1), endsAt = day.AddDays(1.1) });

        static string Encode(DateTimeOffset value) => Uri.EscapeDataString(value.ToString("O"));
        var found = await api.Admin.GetOkAsync($"/api/appointments?from={Encode(day)}&to={Encode(day.AddDays(1))}");
        Assert.Equal(["Vira a noite", "No dia"], found.EnumerateArray().Select(a => a.Text("title")));

        await api.Admin.GetAsync($"/api/appointments?from={Encode(day)}&to={Encode(day.AddDays(200))}").ShouldFailAsync(HttpStatusCode.BadRequest);
        await api.Admin.GetAsync("/api/appointments?from=9999-12-31T00:00:00Z").ShouldFailAsync(HttpStatusCode.BadRequest);
        var problem = await api.Admin.PostAsJsonAsync("/api/appointments", new { title = "X", startsAt = day, endsAt = day })
            .ShouldFailAsync(HttpStatusCode.BadRequest);
        Assert.True(problem.HasError("endsAt"));
    }

    [Fact]
    public async Task Interactions_need_a_link_and_cannot_be_system()
    {
        await api.Admin.PostAsJsonAsync("/api/interactions", new { type = "Note", content = "Solta" }).ShouldFailAsync(HttpStatusCode.BadRequest);
        var customerId = (await api.Admin.PostOkAsync("/api/customers", new { type = "Person", name = "C" })).Id();
        var problem = await api.Admin.PostAsJsonAsync("/api/interactions", new { type = "System", content = "X", customerId })
            .ShouldFailAsync(HttpStatusCode.BadRequest);
        Assert.True(problem.HasError("type"));
    }
}
