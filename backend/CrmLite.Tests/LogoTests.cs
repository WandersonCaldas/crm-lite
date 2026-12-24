using System.Net;
using System.Net.Http.Headers;

namespace CrmLite.Tests;

public class LogoTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly byte[] Png = [0x89, .. "PNG\r\n"u8, 0x1A, 0x0A, 1, 2, 3];
    private static readonly byte[] Jpeg = [0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3];
    private static readonly byte[] Webp = [.. "RIFF"u8, 1, 2, 3, 4, .. "WEBP"u8, 5];

    [Fact]
    public async Task Admin_sends_replaces_and_removes_the_logo()
    {
        var visitor = api.CreateClient();
        string? previous = null;

        foreach (var (content, type) in new[] { (Png, "image/png"), (Jpeg, "image/jpeg"), (Webp, "image/webp") })
        {
            await api.Admin.PutAsync("/api/company/logo", Body(content)).ShouldBeAsync(HttpStatusCode.NoContent);
            var version = await VersionAsync(visitor);

            using var response = await visitor.GetAsync($"/api/company/logo/{version}");
            Assert.Equal(content, await response.Content.ReadAsByteArrayAsync());
            Assert.Equal(type, response.Content.Headers.ContentType?.MediaType);
            Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
            Assert.True(response.Headers.CacheControl!.Public);

            if (previous is not null)
            {
                var stale = await visitor.GetAsync($"/api/company/logo/{previous}");
                Assert.Equal(HttpStatusCode.NotFound, stale.StatusCode);
                Assert.True(stale.Headers.CacheControl!.NoStore);
            }

            previous = version;
        }

        await api.Admin.DeleteAsync("/api/company/logo").ShouldBeAsync(HttpStatusCode.NoContent);
        Assert.Null(await VersionAsync(visitor));
    }

    [Fact]
    public async Task Rejects_what_is_not_an_accepted_image()
    {
        await api.Admin.PutAsync("/api/company/logo", Body("<svg onload=\"alert(1)\"/>"u8.ToArray()))
            .ShouldFailAsync(HttpStatusCode.BadRequest);
        await api.Admin.PutAsync("/api/company/logo", Body([])).ShouldFailAsync(HttpStatusCode.BadRequest);
        await api.Admin.PutAsync("/api/company/logo", Body([.. Png, .. new byte[512 * 1024]]))
            .ShouldFailAsync(HttpStatusCode.RequestEntityTooLarge);
    }

    [Fact]
    public async Task Only_admins_change_the_logo()
    {
        var seller = (await api.CreateSellerAsync()).Client;
        await seller.PutAsync("/api/company/logo", Body(Png)).ShouldFailAsync(HttpStatusCode.Forbidden);
        await seller.DeleteAsync("/api/company/logo").ShouldFailAsync(HttpStatusCode.Forbidden);
        await api.CreateClient().PutAsync("/api/company/logo", Body(Png)).ShouldFailAsync(HttpStatusCode.Unauthorized);
    }

    private static async Task<string?> VersionAsync(HttpClient client) =>
        (await client.GetOkAsync("/api/setup")).Text("logoVersion");

    // O tipo informado é sempre o mesmo de propósito: a API olha o conteúdo.
    private static ByteArrayContent Body(byte[] content) =>
        new(content) { Headers = { ContentType = new MediaTypeHeaderValue("image/png") } };
}
