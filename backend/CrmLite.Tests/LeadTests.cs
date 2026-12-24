using System.Net;
using System.Net.Http.Json;

namespace CrmLite.Tests;

public class LeadTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task Converting_creates_the_customer_and_carries_the_history()
    {
        var leadId = (await api.Admin.PostOkAsync("/api/leads", new
        {
            name = "Carla Dias", company = "Dias & Cia", email = "carla@dias.com", phone = "11900000002", source = "Referral", estimatedValue = 5000,
        })).Id();
        await api.Admin.PostOkAsync("/api/interactions", new { type = "Call", content = "Primeiro contato", leadId });
        await api.Admin.PostOkAsync("/api/tasks", new { title = "Retornar", leadId });

        var result = await api.Admin.PostOkAsync($"/api/leads/{leadId}/convert", new { createOpportunity = true, title = "Projeto" });
        var customerId = result.GetProperty("customerId").GetGuid();
        var opportunityId = result.GetProperty("opportunityId").GetGuid();

        var customer = await api.Admin.GetOkAsync($"/api/customers/{customerId}");
        Assert.Equal("Company", customer.Text("type"));
        Assert.Equal("Dias & Cia", customer.Text("name"));
        var contact = Assert.Single(customer.List("contacts"));
        Assert.Equal("Carla Dias", contact.Text("name"));
        Assert.True(contact.GetProperty("isPrimary").GetBoolean());

        var opportunity = await api.Admin.GetOkAsync($"/api/opportunities/{opportunityId}");
        Assert.Equal(5000m, opportunity.Decimal("value"));
        Assert.Equal("Referral", opportunity.Text("source"));
        Assert.Equal("Prospecção", opportunity.GetProperty("stage").Text("name"));

        var history = await api.Admin.GetOkAsync($"/api/interactions?customerId={customerId}");
        Assert.Contains(history.List("items"), i => i.Text("content") == "Primeiro contato");
        Assert.Equal(1, (await api.Admin.GetOkAsync($"/api/tasks?customerId={customerId}")).Int("total"));

        var lead = await api.Admin.GetOkAsync($"/api/leads/{leadId}");
        Assert.Equal("Converted", lead.Text("status"));
        Assert.Equal(customerId, lead.GetProperty("customer").Id());
        await api.Admin.PostAsJsonAsync($"/api/leads/{leadId}/convert", new { }).ShouldFailAsync(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Lead_without_company_becomes_a_person()
    {
        var leadId = (await api.Admin.PostOkAsync("/api/leads", new { name = "José Lima" })).Id();
        var result = await api.Admin.PostOkAsync($"/api/leads/{leadId}/convert", new { createOpportunity = false });

        Assert.True(result.IsNull("opportunityId"));
        var customer = await api.Admin.GetOkAsync($"/api/customers/{result.GetProperty("customerId").GetGuid()}");
        Assert.Equal("Person", customer.Text("type"));
        Assert.Empty(customer.List("contacts"));
    }

    [Fact]
    public async Task Converted_status_is_reserved_for_the_conversion()
    {
        var problem = await api.Admin.PostAsJsonAsync("/api/leads", new { name = "X", status = "Converted" })
            .ShouldFailAsync(HttpStatusCode.BadRequest);
        Assert.True(problem.HasError("status"));
        await api.Admin.PostAsJsonAsync("/api/leads", new { name = "X", estimatedValue = -1 }).ShouldFailAsync(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Counts_ignore_only_the_status_filter()
    {
        foreach (var status in new[] { "New", "New", "Qualified" })
        {
            await api.Admin.PostOkAsync("/api/leads", new { name = "Contagem", status, source = "Event" });
        }

        await api.Admin.PostOkAsync("/api/leads", new { name = "Contagem", status = "New", source = "Google" });

        var page = await api.Admin.GetOkAsync("/api/leads?search=contagem&source=Event&status=Qualified");
        Assert.Equal(1, page.Int("total"));
        var counts = page.GetProperty("counts");
        Assert.Equal(2, counts.Int("New"));
        Assert.Equal(1, counts.Int("Qualified"));
        Assert.Equal(0, counts.Int("Discarded"));
    }

    [Fact]
    public async Task Deleting_a_lead_removes_its_own_history()
    {
        var leadId = (await api.Admin.PostOkAsync("/api/leads", new { name = "Descartável" })).Id();
        var interactionId = (await api.Admin.PostOkAsync("/api/interactions", new { type = "Note", content = "x", leadId })).Id();

        await api.Admin.DeleteAsync($"/api/leads/{leadId}").ShouldBeAsync(HttpStatusCode.NoContent);
        await api.Admin.DeleteAsync($"/api/interactions/{interactionId}").ShouldFailAsync(HttpStatusCode.NotFound);
    }
}
