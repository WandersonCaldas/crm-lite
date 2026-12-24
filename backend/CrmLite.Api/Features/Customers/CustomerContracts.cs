using System.Linq.Expressions;
using CrmLite.Api.Common;
using CrmLite.Api.Domain;

namespace CrmLite.Api.Features.Customers;

public record CustomerResponse
{
    public required Guid Id { get; init; }
    public required CustomerType Type { get; init; }
    public required string Name { get; init; }
    public string? TradeName { get; init; }
    public string? Document { get; init; }
    public string? Email { get; init; }
    public string? Phone { get; init; }
    public string? Address { get; init; }
    public string? City { get; init; }
    public string? State { get; init; }
    public string? Segment { get; init; }
    public required bool IsActive { get; init; }
    public string? Notes { get; init; }
    public required Ref Owner { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }
    public required DateTimeOffset UpdatedAt { get; init; }
    public required int ContactCount { get; init; }
    public required int OpenOpportunities { get; init; }
    public required decimal OpenValue { get; init; }
    public required decimal WonValue { get; init; }

    /// <summary>Último contato registrado; ignora os eventos gerados pelo sistema.</summary>
    public DateTimeOffset? LastInteractionAt { get; init; }

    public static readonly Expression<Func<Customer, CustomerResponse>> Projection = c => new CustomerResponse
    {
        Id = c.Id,
        Type = c.Type,
        Name = c.Name,
        TradeName = c.TradeName,
        Document = c.Document,
        Email = c.Email,
        Phone = c.Phone,
        Address = c.Address,
        City = c.City,
        State = c.State,
        Segment = c.Segment,
        IsActive = c.IsActive,
        Notes = c.Notes,
        Owner = new Ref(c.OwnerId, c.Owner.Name),
        CreatedAt = c.CreatedAt,
        UpdatedAt = c.UpdatedAt,
        ContactCount = c.Contacts.Count,
        OpenOpportunities = c.Opportunities.Count(o => o.Stage.Kind == StageKind.Open),
        OpenValue = c.Opportunities.Where(o => o.Stage.Kind == StageKind.Open).Sum(o => o.Value),
        WonValue = c.Opportunities.Where(o => o.Stage.Kind == StageKind.Won).Sum(o => o.Value),
        LastInteractionAt = c.Interactions
            .Where(i => i.Type != InteractionType.System)
            .Max(i => (DateTimeOffset?)i.OccurredAt),
    };
}

public record CustomerDetailsResponse : CustomerResponse
{
    [System.Diagnostics.CodeAnalysis.SetsRequiredMembers]
    public CustomerDetailsResponse(CustomerResponse customer, List<ContactResponse> contacts) : base(customer) =>
        Contacts = contacts;

    public List<ContactResponse> Contacts { get; }
}

public record CustomerInput(
    CustomerType? Type,
    string? Name,
    string? TradeName,
    string? Document,
    string? Email,
    string? Phone,
    string? Address,
    string? City,
    string? State,
    string? Segment,
    bool? IsActive,
    string? Notes,
    Guid? OwnerId);

public enum CustomerSort { Name, Recent, Value }

public record CustomerFilter(
    string? Search, bool? IsActive, Guid? OwnerId, QueryEnum<CustomerType>? Type, QueryEnum<CustomerSort>? Sort);

public record ContactResponse(
    Guid Id, Guid CustomerId, string Name, string? Position, string? Email, string? Phone, bool IsPrimary)
{
    public static readonly Expression<Func<Contact, ContactResponse>> Projection = c =>
        new ContactResponse(c.Id, c.CustomerId, c.Name, c.Position, c.Email, c.Phone, c.IsPrimary);
}

public record ContactInput(string? Name, string? Position, string? Email, string? Phone, bool IsPrimary);
