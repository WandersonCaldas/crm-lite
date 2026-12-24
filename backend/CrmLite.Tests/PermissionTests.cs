using System.Net;
using System.Net.Http.Json;

namespace CrmLite.Tests;

public class PermissionTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Theory]
    [InlineData("/api/customers")]
    [InlineData("/api/dashboard")]
    [InlineData("/api/reports/sales/export")]
    [InlineData("/api/users/options")]
    public async Task Anonymous_requests_are_rejected(string url) =>
        await api.CreateClient().GetAsync(url).ShouldFailAsync(HttpStatusCode.Unauthorized);

    [Fact]
    public async Task Sellers_cannot_administer()
    {
        var (_, _, seller) = await api.CreateSellerAsync();
        var stageId = (await seller.GetOkAsync("/api/stages"))[0].Id();

        await seller.GetAsync("/api/users").ShouldFailAsync(HttpStatusCode.Forbidden);
        await seller.PostAsJsonAsync("/api/users", new { }).ShouldFailAsync(HttpStatusCode.Forbidden);
        await seller.PutAsJsonAsync("/api/company", new { name = "Outra" }).ShouldFailAsync(HttpStatusCode.Forbidden);
        await seller.PostAsJsonAsync("/api/stages", new { name = "Nova", color = "blue", probability = 5 })
            .ShouldFailAsync(HttpStatusCode.Forbidden);
        await seller.DeleteAsync($"/api/stages/{stageId}").ShouldFailAsync(HttpStatusCode.Forbidden);

        await seller.GetOkAsync("/api/company");
        await seller.GetOkAsync("/api/users/options");
    }

    [Fact]
    public async Task Sellers_edit_everything_but_delete_only_their_own()
    {
        var (_, _, seller) = await api.CreateSellerAsync();
        var fromAdmin = (await api.Admin.PostOkAsync("/api/customers", new { type = "Person", name = "Do admin" })).Id();
        var own = (await seller.PostOkAsync("/api/customers", new { type = "Person", name = "Do vendedor" })).Id();

        await seller.PutOkAsync($"/api/customers/{fromAdmin}", new
        {
            type = "Person", name = "Editado", ownerId = (await api.Admin.GetOkAsync("/api/auth/me")).Id(),
        });
        await seller.DeleteAsync($"/api/customers/{fromAdmin}").ShouldFailAsync(HttpStatusCode.Forbidden);
        await seller.DeleteAsync($"/api/customers/{own}").ShouldBeAsync(HttpStatusCode.NoContent);
        await api.Admin.DeleteAsync($"/api/customers/{fromAdmin}").ShouldBeAsync(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task Only_the_owner_or_an_admin_transfers_a_record()
    {
        var (sellerId, _, seller) = await api.CreateSellerAsync();
        var adminId = (await api.Admin.GetOkAsync("/api/auth/me")).Id();
        var url = $"/api/customers/{(await api.Admin.PostOkAsync("/api/customers", new { type = "Person", name = "Cliente" })).Id()}";

        var kept = await seller.PutOkAsync(url, new { type = "Person", name = "Sem responsável no corpo" });
        Assert.Equal(adminId, kept.GetProperty("owner").Id());

        var taken = await seller.PutAsJsonAsync(url, new { type = "Person", name = "Cliente", ownerId = sellerId })
            .ShouldFailAsync(HttpStatusCode.BadRequest);
        Assert.True(taken.HasError("ownerId"));

        var given = await api.Admin.PutOkAsync(url, new { type = "Person", name = "Cliente", ownerId = sellerId });
        Assert.Equal(sellerId, given.GetProperty("owner").Id());
        await seller.PutOkAsync(url, new { type = "Person", name = "Cliente", ownerId = adminId });
    }

    [Fact]
    public async Task Interactions_are_edited_only_by_their_author_or_an_admin()
    {
        var (_, _, author) = await api.CreateSellerAsync();
        var (_, _, other) = await api.CreateSellerAsync();
        var customerId = (await author.PostOkAsync("/api/customers", new { type = "Person", name = "Cliente" })).Id();
        var id = (await author.PostOkAsync("/api/interactions", new { type = "Note", content = "Oi", customerId })).Id();

        await other.PutAsJsonAsync($"/api/interactions/{id}", new { type = "Note", content = "X" }).ShouldFailAsync(HttpStatusCode.Forbidden);
        await other.DeleteAsync($"/api/interactions/{id}").ShouldFailAsync(HttpStatusCode.Forbidden);
        await author.PutOkAsync($"/api/interactions/{id}", new { type = "Call", content = "Olá" });
        await api.Admin.DeleteAsync($"/api/interactions/{id}").ShouldBeAsync(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task There_is_always_an_active_admin()
    {
        var me = await api.Admin.GetOkAsync("/api/auth/me");
        var url = $"/api/users/{me.Id()}";

        await api.Admin.PutAsJsonAsync(url, new { name = "Ana", email = ApiFixture.AdminEmail, role = "Seller", isActive = true })
            .ShouldFailAsync(HttpStatusCode.Conflict);
        await api.Admin.PutAsJsonAsync(url, new { name = "Ana", email = ApiFixture.AdminEmail, role = "Admin", isActive = false })
            .ShouldFailAsync(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task User_email_is_unique()
    {
        var problem = await api.Admin.PostAsJsonAsync("/api/users",
            new { name = "Outra", email = ApiFixture.AdminEmail.ToUpperInvariant(), role = "Seller", password = ApiFixture.Password })
            .ShouldFailAsync(HttpStatusCode.Conflict);
        Assert.True(problem.HasError("email"));
    }
}
