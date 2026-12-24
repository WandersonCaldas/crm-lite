using System.Net;
using CrmLite.Api.Common.Security;

namespace CrmLite.Tests;

public class PasswordResetCommandTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task Prints_a_working_password_and_ends_open_sessions()
    {
        var (_, email, session) = await api.CreateSellerAsync();
        var output = new StringWriter();

        Assert.Equal(0, await PasswordResetCommand.RunAsync(api.Services, ["redefinir-senha", $" {email.ToUpperInvariant()} "], output));

        var password = output.ToString().Split('\n')[0].Split(": ")[1].Trim();
        await session.GetAsync("/api/auth/me").ShouldFailAsync(HttpStatusCode.Unauthorized);
        await api.LoginAsync(email, password);
    }

    [Theory]
    [InlineData("redefinir-senha")]
    [InlineData("redefinir-senha", "ninguem@empresa.com.br")]
    public async Task Fails_without_a_known_email(params string[] args) =>
        Assert.Equal(1, await PasswordResetCommand.RunAsync(api.Services, args, new StringWriter()));
}
