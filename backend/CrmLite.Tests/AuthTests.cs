using System.Net;
using System.Net.Http.Json;

namespace CrmLite.Tests;

public class AuthTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task Login_returns_the_profile_and_logout_ends_the_session()
    {
        var client = await api.LoginAsync(ApiFixture.AdminEmail.ToUpperInvariant());

        var me = await client.GetOkAsync("/api/auth/me");
        Assert.Equal(ApiFixture.AdminEmail, me.Text("email"));
        Assert.Equal("Admin", me.Text("role"));
        Assert.Equal("Empresa Teste", me.Text("companyName"));

        await client.PostAsync("/api/auth/logout", null).ShouldBeAsync(HttpStatusCode.NoContent);
        await client.GetAsync("/api/auth/me").ShouldFailAsync(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Remember_creates_a_persistent_cookie()
    {
        async Task<string> LoginCookieAsync(bool remember)
        {
            using var response = await api.CreateClient().PostAsJsonAsync("/api/auth/login",
                new { email = ApiFixture.AdminEmail, password = ApiFixture.Password, remember });
            return Assert.Single(response.Headers.GetValues("Set-Cookie"));
        }

        Assert.Contains("expires=", await LoginCookieAsync(remember: true));
        Assert.DoesNotContain("expires=", await LoginCookieAsync(remember: false));
    }

    [Fact]
    public async Task Account_locks_after_five_failures_without_revealing_it()
    {
        var (_, email, _) = await api.CreateSellerAsync();
        var client = api.CreateClient();

        for (var i = 0; i < 5; i++)
        {
            var failure = await client.PostAsJsonAsync("/api/auth/login", new { email, password = "senha-errada" })
                .ShouldFailAsync(HttpStatusCode.Unauthorized);
            Assert.Equal("E-mail ou senha inválidos.", failure.Text("detail"));
        }

        var locked = await client.PostAsJsonAsync("/api/auth/login", new { email, password = ApiFixture.Password })
            .ShouldFailAsync(HttpStatusCode.Unauthorized);
        var unknown = await client.PostAsJsonAsync("/api/auth/login", new { email = "ninguem@x.com", password = "qualquer-uma" })
            .ShouldFailAsync(HttpStatusCode.Unauthorized);
        Assert.Equal(unknown.Text("detail"), locked.Text("detail"));

        await api.WithDbAsync(async db =>
        {
            var user = db.Users.Single(u => u.Email == email);
            user.LockoutEnd = DateTimeOffset.UtcNow.AddMinutes(-1);
            await db.SaveChangesAsync();
        });
        await api.LoginAsync(email);
    }

    [Fact]
    public async Task Deactivating_a_user_ends_their_sessions()
    {
        var (id, email, seller) = await api.CreateSellerAsync();
        await seller.GetOkAsync("/api/auth/me");

        await api.Admin.PutOkAsync($"/api/users/{id}", new { name = "Vendedor", email, role = "Seller", isActive = false });

        await seller.GetAsync("/api/auth/me").ShouldFailAsync(HttpStatusCode.Unauthorized);
        await api.CreateClient().PostAsJsonAsync("/api/auth/login", new { email, password = ApiFixture.Password })
            .ShouldFailAsync(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Changing_the_role_or_resetting_the_password_ends_the_sessions()
    {
        var (id, email, seller) = await api.CreateSellerAsync();
        await api.Admin.PutOkAsync($"/api/users/{id}", new { name = "Vendedor", email, role = "Admin", isActive = true });
        await seller.GetAsync("/api/auth/me").ShouldFailAsync(HttpStatusCode.Unauthorized);

        var promoted = await api.LoginAsync(email);
        await promoted.GetOkAsync("/api/users");
        await api.Admin.PostAsJsonAsync($"/api/users/{id}/password", new { newPassword = "outra-senha-123" })
            .ShouldBeAsync(HttpStatusCode.NoContent);
        await promoted.GetAsync("/api/auth/me").ShouldFailAsync(HttpStatusCode.Unauthorized);
        await api.LoginAsync(email, "outra-senha-123");
    }

    [Fact]
    public async Task Changing_own_password_keeps_only_the_current_session()
    {
        var (_, email, current) = await api.CreateSellerAsync();
        var other = await api.LoginAsync(email);

        var wrong = await current.PostAsJsonAsync("/api/auth/password",
            new { currentPassword = "errada", newPassword = "nova-senha-123" }).ShouldFailAsync(HttpStatusCode.BadRequest);
        Assert.True(wrong.HasError("currentPassword"));

        await current.PostAsJsonAsync("/api/auth/password",
            new { currentPassword = ApiFixture.Password, newPassword = "nova-senha-123" }).ShouldBeAsync(HttpStatusCode.NoContent);

        await current.GetOkAsync("/api/auth/me");
        await other.GetAsync("/api/auth/me").ShouldFailAsync(HttpStatusCode.Unauthorized);
        await api.LoginAsync(email, "nova-senha-123");
    }

    [Fact]
    public async Task Writes_require_the_csrf_header()
    {
        var client = await api.LoginAsync(ApiFixture.AdminEmail);
        client.DefaultRequestHeaders.Remove("X-CRM");

        await client.GetOkAsync("/api/customers");
        await client.PostAsJsonAsync("/api/customers", new { type = "Person", name = "Teste" })
            .ShouldFailAsync(HttpStatusCode.BadRequest);
        await client.PostAsync("/api/auth/logout", null).ShouldFailAsync(HttpStatusCode.BadRequest);
        await client.GetOkAsync("/api/auth/me");
    }
}

public class RateLimitFixture : ApiFixture
{
    protected override Dictionary<string, string> Settings => new() { ["RateLimiting:AuthPermitsPerMinute"] = "3" };
}

public class RateLimitTests(RateLimitFixture api) : IClassFixture<RateLimitFixture>
{
    [Fact]
    public async Task Too_many_logins_are_rejected()
    {
        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < 5; i++)
        {
            using var response = await api.CreateClient().PostAsJsonAsync("/api/auth/login", new { email = "x@x.com", password = "x" });
            statuses.Add(response.StatusCode);
        }

        Assert.Contains(HttpStatusCode.TooManyRequests, statuses);
        await api.Admin.GetOkAsync("/api/auth/me");
    }
}
