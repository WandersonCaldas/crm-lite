using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace CrmLite.Tests;

public class PipelineTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task Moving_reorders_the_target_column()
    {
        var stages = await StagesAsync();
        var customerId = await CreateCustomerAsync();
        var a = await CreateAsync("A", customerId, stages["Prospecção"]);
        var b = await CreateAsync("B", customerId, stages["Qualificação"]);
        var c = await CreateAsync("C", customerId, stages["Qualificação"]);

        await MoveAsync(a, stages["Qualificação"], 1);
        Assert.Equal(["B", "A", "C"], await ColumnAsync("Qualificação", customerId));

        await MoveAsync(c, stages["Qualificação"], 0);
        Assert.Equal(["C", "B", "A"], await ColumnAsync("Qualificação", customerId));

        await MoveAsync(b, stages["Qualificação"], 99);
        Assert.Equal(["C", "A", "B"], await ColumnAsync("Qualificação", customerId));
    }

    [Fact]
    public async Task Concurrent_moves_keep_positions_unique()
    {
        var stages = await StagesAsync();
        var customerId = await CreateCustomerAsync();
        var ids = new List<Guid>();
        for (var i = 0; i < 8; i++)
        {
            ids.Add(await CreateAsync($"P{i}", customerId, stages["Proposta"]));
        }

        await Task.WhenAll(ids.Select(id => MoveAsync(id, stages["Negociação"], 0)));

        var column = (await BoardAsync()).Single(s => s.Text("name") == "Negociação").List("items");
        Assert.Equal(Enumerable.Range(0, column.Count), column.Select(o => o.Int("position")));
        Assert.Equal(8, column.Count(o => ids.Contains(o.Id())));
    }

    [Fact]
    public async Task Winning_losing_and_reopening_keep_the_dates_consistent()
    {
        var stages = await StagesAsync();
        var id = await CreateAsync("Negócio", await CreateCustomerAsync(), stages["Negociação"]);

        var won = await MoveAsync(id, stages["Ganho"], 0);
        Assert.False(won.IsNull("closedAt"));

        var missing = await api.Admin.PostAsJsonAsync($"/api/opportunities/{id}/move", new { stageId = stages["Perdido"], index = 0 })
            .ShouldFailAsync(HttpStatusCode.BadRequest);
        Assert.True(missing.HasError("lostReason"));

        var lost = await api.Admin.PostOkAsync($"/api/opportunities/{id}/move", new { stageId = stages["Perdido"], index = 0, lostReason = "Preço" });
        Assert.Equal("Preço", lost.Text("lostReason"));
        Assert.False(lost.IsNull("closedAt"));

        var reopened = await MoveAsync(id, stages["Proposta"], 0);
        Assert.True(reopened.IsNull("closedAt"));
        Assert.True(reopened.IsNull("lostReason"));

        var history = (await api.Admin.GetOkAsync($"/api/interactions?opportunityId={id}&type=System")).List("items");
        Assert.Equal(3, history.Count);
        Assert.Contains("Motivo da perda: Preço", history[1].Text("content"));
        await api.Admin.DeleteAsync($"/api/interactions/{history[0].Id()}").ShouldFailAsync(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Index_counts_only_the_closed_deals_visible_on_the_board()
    {
        var stages = await StagesAsync();
        var customerId = await CreateCustomerAsync();
        var old = await CreateAsync("Antigo", customerId, stages["Ganho"]);
        await CreateAsync("Recente", customerId, stages["Ganho"]);
        await api.WithDbAsync(async db =>
        {
            db.Opportunities.Single(o => o.Id == old).ClosedAt = DateTimeOffset.UtcNow.AddDays(-40);
            await db.SaveChangesAsync();
        });

        var id = await CreateAsync("Novo", customerId, stages["Proposta"]);
        await MoveAsync(id, stages["Ganho"], 0);
        Assert.Equal(["Novo", "Recente"], await ColumnAsync("Ganho", customerId));
    }

    [Fact]
    public async Task Customer_totals_follow_the_deals_and_block_deletion()
    {
        var stages = await StagesAsync();
        var customerId = await CreateCustomerAsync();
        await CreateAsync("Aberta", customerId, stages["Proposta"], 100);
        await CreateAsync("Ganha", customerId, stages["Ganho"], 250.75m);

        var customer = await api.Admin.GetOkAsync($"/api/customers/{customerId}");
        Assert.Equal(1, customer.Int("openOpportunities"));
        Assert.Equal(100m, customer.Decimal("openValue"));
        Assert.Equal(250.75m, customer.Decimal("wonValue"));

        await api.Admin.DeleteAsync($"/api/customers/{customerId}").ShouldFailAsync(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Contact_must_belong_to_the_customer_and_history_follows_a_customer_change()
    {
        var stages = await StagesAsync();
        var first = await CreateCustomerAsync();
        var second = await CreateCustomerAsync();
        var contactId = (await api.Admin.PostOkAsync($"/api/customers/{first}/contacts", new { name = "Rui" })).Id();

        var problem = await api.Admin.PostAsJsonAsync("/api/opportunities",
            new { title = "X", customerId = second, contactId, stageId = stages["Proposta"] }).ShouldFailAsync(HttpStatusCode.BadRequest);
        Assert.True(problem.HasError("contactId"));

        var id = await CreateAsync("Y", first, stages["Proposta"]);
        await api.Admin.PostOkAsync("/api/interactions", new { type = "Note", content = "Anotação", opportunityId = id });
        await api.Admin.PutOkAsync($"/api/opportunities/{id}", new { title = "Y", customerId = second, stageId = stages["Proposta"], value = 1 });
        Assert.Equal(1, (await api.Admin.GetOkAsync($"/api/interactions?customerId={second}")).Int("total"));
    }

    private async Task<Dictionary<string, Guid>> StagesAsync() =>
        (await api.Admin.GetOkAsync("/api/stages")).EnumerateArray().ToDictionary(s => s.Text("name")!, s => s.Id());

    private async Task<Guid> CreateCustomerAsync() =>
        (await api.Admin.PostOkAsync("/api/customers", new { type = "Company", name = "Cliente" })).Id();

    private async Task<Guid> CreateAsync(string title, Guid customerId, Guid stageId, decimal value = 10) =>
        (await api.Admin.PostOkAsync("/api/opportunities", new { title, customerId, stageId, value })).Id();

    private Task<JsonElement> MoveAsync(Guid id, Guid stageId, int index) =>
        api.Admin.PostOkAsync($"/api/opportunities/{id}/move", new { stageId, index });

    private async Task<List<JsonElement>> BoardAsync() => (await api.Admin.GetOkAsync("/api/opportunities/board")).List("stages");

    private async Task<List<string?>> ColumnAsync(string stage, Guid customerId) =>
        [.. (await BoardAsync()).Single(s => s.Text("name") == stage).List("items")
            .Where(o => o.GetProperty("customer").Id() == customerId)
            .Select(o => o.Text("title"))];
}

public class StageTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task Stages_are_created_reordered_and_deleted_keeping_won_and_lost_last()
    {
        var created = await api.Admin.PostOkAsync("/api/stages", new { name = "Visita", color = "teal", probability = 40 });
        Assert.Equal("Open", created.Text("kind"));
        Assert.Equal(["Prospecção", "Qualificação", "Proposta", "Negociação", "Visita", "Ganho", "Perdido"], await NamesAsync());

        var stages = (await api.Admin.GetOkAsync("/api/stages")).EnumerateArray().ToList();
        var open = stages.Where(s => s.Text("kind") == "Open").Select(s => s.Id()).Reverse().ToList();
        await api.Admin.PostOkAsync("/api/stages/reorder", new { ids = open });
        Assert.Equal(["Visita", "Negociação", "Proposta", "Qualificação", "Prospecção", "Ganho", "Perdido"], await NamesAsync());

        await api.Admin.PostAsJsonAsync("/api/stages/reorder", new { ids = open.Skip(1) }).ShouldFailAsync(HttpStatusCode.BadRequest);
        await api.Admin.PostAsJsonAsync("/api/stages", new { name = "X", color = "pink", probability = 101 })
            .ShouldFailAsync(HttpStatusCode.BadRequest);

        var won = stages.Single(s => s.Text("kind") == "Won");
        await api.Admin.DeleteAsync($"/api/stages/{won.Id()}").ShouldFailAsync(HttpStatusCode.Conflict);

        var customerId = (await api.Admin.PostOkAsync("/api/customers", new { type = "Person", name = "C" })).Id();
        await api.Admin.PostOkAsync("/api/opportunities", new { title = "O", customerId, stageId = created.Id() });
        await api.Admin.DeleteAsync($"/api/stages/{created.Id()}").ShouldFailAsync(HttpStatusCode.Conflict);

        await api.Admin.DeleteAsync($"/api/stages/{open[^1]}").ShouldBeAsync(HttpStatusCode.NoContent);
        Assert.Equal(["Visita", "Negociação", "Proposta", "Qualificação", "Ganho", "Perdido"], await NamesAsync());
    }

    private async Task<List<string?>> NamesAsync() =>
        [.. (await api.Admin.GetOkAsync("/api/stages")).EnumerateArray().Select(s => s.Text("name"))];
}
