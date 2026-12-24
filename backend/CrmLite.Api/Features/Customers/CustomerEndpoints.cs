using System.Security.Claims;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Customers;

public static class CustomerEndpoints
{
    private const int MaxOptions = 20;

    public static void MapCustomers(this IEndpointRouteBuilder api)
    {
        var group = api.MapGroup("/customers").WithTags("Clientes");
        group.MapGet("", List);
        group.MapGet("/options", GetOptions);
        group.MapGet("/export", Export);
        group.MapGet("/{id:guid}", Get);
        group.MapPost("", Create);
        group.MapPut("/{id:guid}", Update);
        group.MapDelete("/{id:guid}", Delete);
    }

    private static Task<PagedResult<CustomerResponse>> List(
        [AsParameters] CustomerFilter filter, int? page, int? pageSize, CrmDbContext db, CancellationToken ct) =>
        Query(db, filter).ToPagedAsync(page, pageSize, ct);

    private static Task<List<Ref>> GetOptions(string? search, CrmDbContext db, CancellationToken ct) =>
        ApplySearch(db.Customers, search)
            .OrderByDescending(c => c.IsActive)
            .ThenBy(c => c.Name)
            .Take(MaxOptions)
            .Select(c => new Ref(c.Id, c.Name))
            .ToListAsync(ct);

    private static async Task<IResult> Export(
        [AsParameters] CustomerFilter filter, CrmDbContext db, AppClock clock, CancellationToken ct)
    {
        var csv = new CsvBuilder(
            "Nome", "Nome fantasia", "Tipo", "CPF/CNPJ", "E-mail", "Telefone", "Endereço", "Cidade", "UF", "Segmento",
            "Situação", "Responsável", "Oportunidades em aberto", "Valor em aberto", "Valor ganho", "Cadastrado em", "Observações");

        await foreach (var customer in Query(db, filter).AsAsyncEnumerable().WithCancellation(ct))
        {
            csv.AddRow(
                customer.Name, customer.TradeName, Labels.Of(customer.Type), customer.Document, customer.Email, customer.Phone,
                customer.Address, customer.City, customer.State, customer.Segment, customer.IsActive ? "Ativo" : "Inativo",
                customer.Owner.Name, customer.OpenOpportunities, customer.OpenValue, customer.WonValue,
                clock.ToLocalDate(customer.CreatedAt), customer.Notes);
        }

        return csv.ToFile($"clientes-{clock.Today:yyyy-MM-dd}.csv");
    }

    private static Task<CustomerDetailsResponse> Get(Guid id, CrmDbContext db, CancellationToken ct) =>
        GetDetailsAsync(db, id, ct);

    private static async Task<Created<CustomerDetailsResponse>> Create(
        CustomerInput input, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var customer = new Customer { Name = "" };
        await ApplyAsync(customer, input, previousOwnerId: null, db, user, ct);

        db.Add(customer);
        await db.SaveChangesAsync(ct);
        return TypedResults.Created($"/api/customers/{customer.Id}", await GetDetailsAsync(db, customer.Id, ct));
    }

    private static async Task<CustomerDetailsResponse> Update(
        Guid id, CustomerInput input, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var customer = await db.Customers.FirstOrDefaultAsync(c => c.Id == id, ct) ?? throw NotFound();
        await ApplyAsync(customer, input, customer.OwnerId, db, user, ct);

        await db.SaveChangesAsync(ct);
        return await GetDetailsAsync(db, id, ct);
    }

    private static async Task<NoContent> Delete(Guid id, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var customer = await db.Customers.FirstOrDefaultAsync(c => c.Id == id, ct) ?? throw NotFound();
        user.EnsureCanDelete(customer.OwnerId);

        if (await db.Opportunities.AnyAsync(o => o.CustomerId == id, ct))
        {
            throw ApiException.Conflict("Este cliente tem oportunidades. Exclua-as antes ou marque o cliente como inativo.");
        }

        db.Remove(customer);
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    private static async Task ApplyAsync(
        Customer customer, CustomerInput input, Guid? previousOwnerId, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var validator = new Validator();
        customer.Type = validator.Required("type", input.Type);
        customer.Name = validator.Required("name", input.Name, FieldLimits.Name);
        customer.TradeName = validator.Optional("tradeName", input.TradeName, FieldLimits.Name);
        customer.Document = validator.Document("document", input.Document);
        customer.Email = validator.Email("email", input.Email);
        customer.Phone = validator.Phone("phone", input.Phone);
        customer.Address = validator.Optional("address", input.Address, FieldLimits.Address);
        customer.City = validator.Optional("city", input.City, FieldLimits.ShortText);
        customer.State = validator.State("state", input.State);
        customer.Segment = validator.Optional("segment", input.Segment, FieldLimits.ShortText);
        customer.IsActive = input.IsActive ?? customer.IsActive;
        customer.Notes = validator.Optional("notes", input.Notes, FieldLimits.Notes);
        customer.OwnerId = await db.ResolveOwnerAsync(validator, input.OwnerId, user.GetId(), previousOwnerId, ct);
        validator.ThrowIfInvalid();

        if (customer.Document is not null
            && await db.Customers.AnyAsync(c => c.Document == customer.Document && c.Id != customer.Id, ct))
        {
            throw ApiException.Conflict("Já existe um cliente com este CPF ou CNPJ.", "document");
        }
    }

    private static IQueryable<CustomerResponse> Query(CrmDbContext db, CustomerFilter filter)
    {
        var customers = ApplySearch(db.Customers, filter.Search);

        if (filter.IsActive is { } isActive)
        {
            customers = customers.Where(c => c.IsActive == isActive);
        }

        if (filter.OwnerId is { } ownerId)
        {
            customers = customers.Where(c => c.OwnerId == ownerId);
        }

        if (filter.Type?.Value is { } type)
        {
            customers = customers.Where(c => c.Type == type);
        }

        var responses = customers.Select(CustomerResponse.Projection);
        var ordered = filter.Sort?.Value switch
        {
            CustomerSort.Recent => responses.OrderByDescending(c => c.CreatedAt),
            CustomerSort.Value => responses.OrderByDescending(c => c.OpenValue).ThenByDescending(c => c.WonValue),
            _ => responses.OrderBy(c => c.Name),
        };
        return ordered.ThenBy(c => c.Id);
    }

    private static IQueryable<Customer> ApplySearch(IQueryable<Customer> customers, string? search)
    {
        if (SearchPattern.Contains(search) is not { } pattern)
        {
            return customers;
        }

        var code = SearchPattern.ContainsCode(search);
        return customers.Where(c =>
            CrmDbContext.Matches(c.Name, pattern)
            || CrmDbContext.Matches(c.TradeName, pattern)
            || CrmDbContext.Matches(c.Email, pattern)
            || CrmDbContext.Matches(c.City, pattern)
            || CrmDbContext.Matches(c.Segment, pattern)
            || CrmDbContext.Matches(c.Document, code)
            || CrmDbContext.Matches(c.Phone, code));
    }

    private static async Task<CustomerDetailsResponse> GetDetailsAsync(CrmDbContext db, Guid id, CancellationToken ct)
    {
        var customer = await db.Customers.Where(c => c.Id == id).Select(CustomerResponse.Projection).FirstOrDefaultAsync(ct)
            ?? throw NotFound();

        var contacts = await db.Contacts
            .Where(c => c.CustomerId == id)
            .OrderByDescending(c => c.IsPrimary)
            .ThenBy(c => c.Name)
            .Select(ContactResponse.Projection)
            .ToListAsync(ct);

        return new CustomerDetailsResponse(customer, contacts);
    }

    private static ApiException NotFound() => ApiException.NotFound("Cliente não encontrado.");
}
