using System.Net;
using System.Net.Http.Json;

namespace CrmLite.Tests;

public class HostingTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task Health_is_public()
    {
        using var response = await api.CreateClient().GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Theory]
    [InlineData("/api/nao-existe")]
    [InlineData("/scalar")]
    [InlineData("/openapi/v1.json")]
    [InlineData("/assets/antigo.js")]
    public async Task Unknown_server_routes_do_not_fall_back_to_the_app(string url) =>
        await api.CreateClient().GetAsync(url).ShouldFailAsync(HttpStatusCode.NotFound);

    [Fact]
    public async Task Responses_carry_security_headers_even_on_errors()
    {
        using var response = await api.Admin.GetAsync($"/api/customers/{Guid.NewGuid()}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Contains("frame-ancestors 'none'", Assert.Single(response.Headers.GetValues("Content-Security-Policy")));
        Assert.Equal("nosniff", Assert.Single(response.Headers.GetValues("X-Content-Type-Options")));
        Assert.True(response.Headers.CacheControl?.NoStore);
    }

    [Fact]
    public async Task Malformed_json_is_a_bad_request()
    {
        using var content = new StringContent("{ \"name\": ", System.Text.Encoding.UTF8, "application/json");
        await api.Admin.PostAsync("/api/customers", content).ShouldFailAsync(HttpStatusCode.BadRequest);
        await api.Admin.PostAsJsonAsync("/api/opportunities", new { value = "caro" }).ShouldFailAsync(HttpStatusCode.BadRequest);
    }
}
