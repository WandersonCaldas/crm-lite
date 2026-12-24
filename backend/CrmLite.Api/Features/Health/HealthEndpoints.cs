using CrmLite.Api.Common;
using CrmLite.Api.Data;

namespace CrmLite.Api.Features.Health;

public static class HealthEndpoints
{
    public static void MapHealth(this IEndpointRouteBuilder app) =>
        app.MapGet("/health", Check).AllowAnonymous().WithTags("Saúde");

    private static async Task<IResult> Check(CrmDbContext db, CancellationToken ct) =>
        await db.Database.CanConnectAsync(ct)
            ? Results.Ok(new { status = "ok" })
            : Problems.Create(StatusCodes.Status503ServiceUnavailable, "Banco de dados indisponível.");
}
