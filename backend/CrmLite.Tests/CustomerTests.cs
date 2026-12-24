using System.Net;
using System.Net.Http.Json;
using System.Text;

namespace CrmLite.Tests;

public class CustomerTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task Create_normalizes_fields_and_returns_the_full_record()
    {
        using var response = await api.Admin.PostAsJsonAsync("/api/customers", new
        {
            type = "Company",
            name = "  Padaria São João  ",
            document = "12.abc.345/01de-35",
            email = "Contato@Padaria.com.br",
            phone = "(11) 90000-0001",
            state = "sp",
            notes = "   ",
        });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var customer = await api.Admin.GetOkAsync(response.Headers.Location!.ToString());
        Assert.Equal("Padaria São João", customer.Text("name"));
        Assert.Equal("12ABC34501DE35", customer.Text("document"));
        Assert.Equal("contato@padaria.com.br", customer.Text("email"));
        Assert.Equal("11900000001", customer.Text("phone"));
        Assert.Equal("SP", customer.Text("state"));
        Assert.True(customer.IsNull("notes"));
        Assert.True(customer.GetProperty("isActive").GetBoolean());
        Assert.Equal("Ana Souza", customer.GetProperty("owner").Text("name"));
        Assert.Empty(customer.List("contacts"));

        var duplicate = await api.Admin.PostAsJsonAsync("/api/customers",
            new { type = "Company", name = "Outra", document = "12ABC34501DE35" }).ShouldFailAsync(HttpStatusCode.Conflict);
        Assert.True(duplicate.HasError("document"));
    }

    [Fact]
    public async Task Validation_reports_every_invalid_field()
    {
        var problem = await api.Admin.PostAsJsonAsync("/api/customers", new
        {
            name = new string('x', 161),
            document = "529.982.247-24",
            email = "invalido",
            phone = "123",
            state = "XX",
            ownerId = Guid.NewGuid(),
        }).ShouldFailAsync(HttpStatusCode.BadRequest);

        Assert.All(["type", "name", "document", "email", "phone", "state", "ownerId"], field => Assert.True(problem.HasError(field), field));

        var wrongType = await api.Admin.PostAsJsonAsync("/api/customers", new { type = "Alien", name = "X" })
            .ShouldFailAsync(HttpStatusCode.BadRequest);
        Assert.True(wrongType.HasError("type"));
    }

    [Fact]
    public async Task Search_ignores_accents_and_escapes_wildcards()
    {
        await CreateAsync("Açaí 100% Natural");
        await CreateAsync("Açaí 1000 Sabores");

        Assert.Equal(2, (await api.Admin.GetOkAsync("/api/customers?search=ACAI")).Int("total"));
        Assert.Equal(1, (await api.Admin.GetOkAsync("/api/customers?search=100%25")).Int("total"));
        Assert.Equal(0, (await api.Admin.GetOkAsync("/api/customers?search=a_ai")).Int("total"));

        var found = await api.Admin.GetOkAsync("/api/search?q=acai");
        Assert.Equal(2, found.GetArrayLength());
        Assert.Equal("Customer", found[0].Text("kind"));
        Assert.Equal(0, (await api.Admin.GetOkAsync("/api/search?q=a")).GetArrayLength());
    }

    [Fact]
    public async Task Paging_limits_the_page_size()
    {
        await CreateAsync("Primeiro");
        await CreateAsync("Segundo");

        var page = await api.Admin.GetOkAsync("/api/customers?page=2&pageSize=1&sort=recent");
        Assert.Single(page.List("items"));
        Assert.Equal(2, page.Int("page"));
        Assert.True(page.Int("total") >= 2);
        Assert.Equal(100, (await api.Admin.GetOkAsync("/api/customers?pageSize=5000")).Int("pageSize"));
    }

    [Fact]
    public async Task Update_and_delete()
    {
        var id = await CreateAsync("Antes");
        var updated = await api.Admin.PutOkAsync($"/api/customers/{id}", new { type = "Company", name = "Depois", isActive = false });
        Assert.Equal("Depois", updated.Text("name"));
        Assert.False(updated.GetProperty("isActive").GetBoolean());

        await api.Admin.DeleteAsync($"/api/customers/{id}").ShouldBeAsync(HttpStatusCode.NoContent);
        await api.Admin.GetAsync($"/api/customers/{id}").ShouldFailAsync(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Only_one_contact_is_primary()
    {
        var id = await CreateAsync("Com contatos");
        var first = await api.Admin.PostOkAsync($"/api/customers/{id}/contacts", new { name = "Um", isPrimary = true });
        var second = await api.Admin.PostOkAsync($"/api/customers/{id}/contacts", new { name = "Dois", isPrimary = true });

        async Task<string?> PrimaryAsync() => Assert.Single(
            (await api.Admin.GetOkAsync($"/api/customers/{id}")).List("contacts"),
            c => c.GetProperty("isPrimary").GetBoolean()).Text("name");

        Assert.Equal("Dois", await PrimaryAsync());
        await api.Admin.PutOkAsync($"/api/contacts/{first.Id()}", new { name = "Um", isPrimary = true });
        Assert.Equal("Um", await PrimaryAsync());

        await api.Admin.DeleteAsync($"/api/contacts/{second.Id()}").ShouldBeAsync(HttpStatusCode.NoContent);
        Assert.Equal(1, (await api.Admin.GetOkAsync($"/api/customers/{id}")).Int("contactCount"));
    }

    [Fact]
    public async Task Export_is_safe_for_spreadsheets()
    {
        var id = await CreateAsync("=HYPERLINK(\"http://x\")");
        var stageId = (await api.Admin.GetOkAsync("/api/stages"))[0].Id();
        await api.Admin.PostOkAsync("/api/opportunities", new { title = "Venda", customerId = id, stageId, value = 1234.5 });

        using var response = await api.Admin.GetAsync("/api/customers/export?search=hyperlink");
        Assert.Equal("text/csv", response.Content.Headers.ContentType?.MediaType);
        var bytes = await response.Content.ReadAsByteArrayAsync();
        Assert.Equal(Encoding.UTF8.GetPreamble(), bytes[..3]);

        var lines = Encoding.UTF8.GetString(bytes[3..]).Split("\r\n", StringSplitOptions.RemoveEmptyEntries);
        Assert.Equal(2, lines.Length);
        Assert.StartsWith("Nome;Nome fantasia;", lines[0]);
        Assert.StartsWith("\"'=HYPERLINK(\"\"http://x\"\")\";", lines[1]);
        Assert.Contains(";1;1234,50;0,00;", lines[1]);
    }

    private async Task<Guid> CreateAsync(string name) =>
        (await api.Admin.PostOkAsync("/api/customers", new { type = "Company", name })).Id();
}
