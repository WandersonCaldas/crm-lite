using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Company;

/// <summary>Dados da empresa, com o mesmo formato na leitura e na escrita.</summary>
public record CompanyData(
    string? Name, string? Document, string? Email, string? Phone, string? Address, string? City, string? State);

public static class CompanyEndpoints
{
    public static void MapCompany(this IEndpointRouteBuilder api)
    {
        var group = api.MapGroup("/company").WithTags("Empresa");
        group.MapGet("", Get);
        group.MapPut("", Update).RequireAuthorization(SecuritySetup.AdminPolicy);
        group.MapLogo();
    }

    private static async Task<CompanyData> Get(CrmDbContext db, CancellationToken ct) =>
        ToData(await db.Company.SingleAsync(ct));

    private static async Task<CompanyData> Update(CompanyData input, CrmDbContext db, CancellationToken ct)
    {
        var company = await db.Company.SingleAsync(ct);

        var validator = new Validator();
        company.Name = validator.Required("name", input.Name, FieldLimits.Name);
        company.Document = validator.Document("document", input.Document);
        company.Email = validator.Email("email", input.Email);
        company.Phone = validator.Phone("phone", input.Phone);
        company.Address = validator.Optional("address", input.Address, FieldLimits.Address);
        company.City = validator.Optional("city", input.City, FieldLimits.ShortText);
        company.State = validator.State("state", input.State);
        validator.ThrowIfInvalid();

        await db.SaveChangesAsync(ct);
        return ToData(company);
    }

    private static CompanyData ToData(CompanyProfile company) => new(
        company.Name, company.Document, company.Email, company.Phone, company.Address, company.City, company.State);
}
