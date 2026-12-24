using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace CrmLite.Tests;

public static class HttpExtensions
{
    public static Task<JsonElement> GetOkAsync(this HttpClient client, string url) =>
        ReadOkAsync(client.GetAsync(url));

    public static Task<JsonElement> PostOkAsync(this HttpClient client, string url, object body) =>
        ReadOkAsync(client.PostAsJsonAsync(url, body));

    public static Task<JsonElement> PutOkAsync(this HttpClient client, string url, object body) =>
        ReadOkAsync(client.PutAsJsonAsync(url, body));

    /// <summary>Confere o status e devolve o ProblemDetails da resposta.</summary>
    public static async Task<JsonElement> ShouldFailAsync(this Task<HttpResponseMessage> request, HttpStatusCode expected)
    {
        using var response = await request;
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == expected, $"Esperado {expected}, recebido {response.StatusCode}: {body}");
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        return JsonElement.Parse(body);
    }

    public static async Task ShouldBeAsync(this Task<HttpResponseMessage> request, HttpStatusCode expected)
    {
        using var response = await request;
        Assert.Equal(expected, response.StatusCode);
    }

    public static Guid Id(this JsonElement element) => element.GetProperty("id").GetGuid();

    public static string? Text(this JsonElement element, string property) => element.GetProperty(property).GetString();

    public static int Int(this JsonElement element, string property) => element.GetProperty(property).GetInt32();

    public static decimal Decimal(this JsonElement element, string property) => element.GetProperty(property).GetDecimal();

    public static List<JsonElement> List(this JsonElement element, string property) =>
        [.. element.GetProperty(property).EnumerateArray()];

    public static bool IsNull(this JsonElement element, string property) =>
        element.GetProperty(property).ValueKind == JsonValueKind.Null;

    public static bool HasError(this JsonElement problem, string field) =>
        problem.TryGetProperty("errors", out var errors) && errors.TryGetProperty(field, out _);

    private static async Task<JsonElement> ReadOkAsync(Task<HttpResponseMessage> request)
    {
        using var response = await request;
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.IsSuccessStatusCode, $"{(int)response.StatusCode}: {body}");
        return JsonElement.Parse(body);
    }
}
