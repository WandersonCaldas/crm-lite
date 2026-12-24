using System.Security.Claims;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Customers;

public static class ContactEndpoints
{
    public static void MapContacts(this IEndpointRouteBuilder api)
    {
        api.MapPost("/customers/{id:guid}/contacts", Create).WithTags("Contatos");

        var group = api.MapGroup("/contacts/{id:guid}").WithTags("Contatos");
        group.MapPut("", Update);
        group.MapDelete("", Delete);
    }

    private static async Task<Created<ContactResponse>> Create(
        Guid id, ContactInput input, CrmDbContext db, CancellationToken ct)
    {
        if (!await db.Customers.AnyAsync(c => c.Id == id, ct))
        {
            throw ApiException.NotFound("Cliente não encontrado.");
        }

        var contact = new Contact { CustomerId = id, Name = "" };
        Apply(contact, input);
        db.Add(contact);
        await SaveAsync(contact, db, ct);
        return TypedResults.Created($"/api/contacts/{contact.Id}", ToResponse(contact));
    }

    private static async Task<ContactResponse> Update(Guid id, ContactInput input, CrmDbContext db, CancellationToken ct)
    {
        var contact = await db.Contacts.FirstOrDefaultAsync(c => c.Id == id, ct) ?? throw NotFound();
        Apply(contact, input);
        await SaveAsync(contact, db, ct);
        return ToResponse(contact);
    }

    private static async Task<NoContent> Delete(Guid id, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var contact = await db.Contacts.Include(c => c.Customer).FirstOrDefaultAsync(c => c.Id == id, ct) ?? throw NotFound();
        user.EnsureCanDelete(contact.Customer.OwnerId);

        db.Remove(contact);
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    private static void Apply(Contact contact, ContactInput input)
    {
        var validator = new Validator();
        contact.Name = validator.Required("name", input.Name, FieldLimits.Name);
        contact.Position = validator.Optional("position", input.Position, FieldLimits.ShortText);
        contact.Email = validator.Email("email", input.Email);
        contact.Phone = validator.Phone("phone", input.Phone);
        contact.IsPrimary = input.IsPrimary;
        validator.ThrowIfInvalid();
    }

    /// <summary>Grava o contato e, se ele for o principal, tira a marca do anterior.</summary>
    private static async Task SaveAsync(Contact contact, CrmDbContext db, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        if (contact.IsPrimary)
        {
            await db.Contacts
                .Where(c => c.CustomerId == contact.CustomerId && c.Id != contact.Id && c.IsPrimary)
                .ExecuteUpdateAsync(other => other.SetProperty(c => c.IsPrimary, false), ct);
        }

        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
    }

    private static ContactResponse ToResponse(Contact c) =>
        new(c.Id, c.CustomerId, c.Name, c.Position, c.Email, c.Phone, c.IsPrimary);

    private static ApiException NotFound() => ApiException.NotFound("Contato não encontrado.");
}
