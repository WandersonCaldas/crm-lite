using System.Net;
using System.Net.Http.Json;

namespace CrmLite.Tests;

public class EmptyInstallFixture : ApiFixture
{
    protected override bool RunSetup => false;
}

public class SetupTests(EmptyInstallFixture api) : IClassFixture<EmptyInstallFixture>
{
    [Fact]
    public async Task Setup_happens_only_once_even_with_simultaneous_requests()
    {
        var client = api.CreateClient();
        Assert.True((await client.GetOkAsync("/api/setup")).GetProperty("needsSetup").GetBoolean());

        var invalid = await client.PostAsJsonAsync("/api/setup", new { companyName = "", email = "x", password = "curta" })
            .ShouldFailAsync(HttpStatusCode.BadRequest);
        Assert.All(new[] { "companyName", "name", "email", "password" }, field => Assert.True(invalid.HasError(field), field));

        var responses = await Task.WhenAll(Enumerable.Range(0, 5).Select(i => api.CreateClient().PostAsJsonAsync("/api/setup", new
        {
            companyName = "Empresa",
            name = "Ana",
            email = $"ana{i}@empresa.com.br",
            password = ApiFixture.Password,
            loadDemo = false,
        })));

        var winner = Assert.Single(responses, r => r.StatusCode == HttpStatusCode.OK);
        Assert.Equal(4, responses.Count(r => r.StatusCode == HttpStatusCode.Conflict));
        Assert.Contains(winner.Headers.GetValues("Set-Cookie"), c =>
            c.StartsWith("crmlite.session=") && c.Contains("httponly") && c.Contains("samesite=strict"));
        Assert.False((await client.GetOkAsync("/api/setup")).GetProperty("needsSetup").GetBoolean());
    }
}
