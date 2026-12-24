using System.Security.Cryptography;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Company;

public static class LogoEndpoints
{
    public static void MapLogo(this RouteGroupBuilder company)
    {
        // Pública porque aparece na tela de login.
        company.MapGet("/logo/{version}", Get).AllowAnonymous();
        company.MapPut("/logo", Update)
            .RequireAuthorization(SecuritySetup.AdminPolicy)
            .Accepts<byte[]>("image/png", "image/jpeg", "image/webp");
        company.MapDelete("/logo", Delete).RequireAuthorization(SecuritySetup.AdminPolicy);
    }

    private static async Task<IResult> Get(string version, CrmDbContext db, HttpContext context, CancellationToken ct)
    {
        var logo = await db.CompanyLogo.AsNoTracking().SingleOrDefaultAsync(l => l.Version == version, ct)
            ?? throw ApiException.NotFound();

        context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        return Results.Bytes(logo.Content, logo.ContentType);
    }

    private static async Task<IResult> Update(HttpRequest request, CrmDbContext db, CancellationToken ct)
    {
        var content = await ReadAsync(request.Body, ct);
        var contentType = DetectType(content)
            ?? throw ApiException.BadRequest("Envie uma imagem PNG, JPG ou WebP.");

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.LockAsync(AdvisoryLock.Logo, ct);
        await db.CompanyLogo.ExecuteDeleteAsync(ct);
        db.Add(new CompanyLogo
        {
            Content = content,
            ContentType = contentType,
            Version = Convert.ToHexStringLower(SHA256.HashData(content))[..16],
        });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.NoContent();
    }

    private static async Task<IResult> Delete(CrmDbContext db, CancellationToken ct)
    {
        await db.CompanyLogo.ExecuteDeleteAsync(ct);
        return Results.NoContent();
    }

    private static async Task<byte[]> ReadAsync(Stream body, CancellationToken ct)
    {
        var buffer = new byte[CompanyLogo.MaxBytes + 1];
        var length = await body.ReadAtLeastAsync(buffer, buffer.Length, throwOnEndOfStream: false, ct);
        return length <= CompanyLogo.MaxBytes
            ? buffer[..length]
            : throw new ApiException(StatusCodes.Status413PayloadTooLarge, "A logo deve ter no máximo 512 KB.");
    }

    /// <summary>Reconhece o formato pelo conteúdo, pois o tipo informado por quem envia não é confiável.</summary>
    private static string? DetectType(ReadOnlySpan<byte> content)
    {
        if (content.StartsWith((ReadOnlySpan<byte>)[0x89, .. "PNG\r\n"u8, 0x1A, 0x0A]))
        {
            return "image/png";
        }

        if (content.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]))
        {
            return "image/jpeg";
        }

        return content.Length >= 12 && content.StartsWith("RIFF"u8) && content[8..].StartsWith("WEBP"u8) ? "image/webp" : null;
    }
}
