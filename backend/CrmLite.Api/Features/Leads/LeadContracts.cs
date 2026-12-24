using System.Linq.Expressions;
using CrmLite.Api.Common;
using CrmLite.Api.Domain;

namespace CrmLite.Api.Features.Leads;

public record LeadResponse
{
    public required Guid Id { get; init; }
    public required string Name { get; init; }
    public string? Company { get; init; }
    public string? Email { get; init; }
    public string? Phone { get; init; }
    public required LeadSource Source { get; init; }
    public required LeadStatus Status { get; init; }
    public decimal? EstimatedValue { get; init; }
    public string? Notes { get; init; }
    public required Ref Owner { get; init; }
    public Ref? Customer { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }
    public required DateTimeOffset UpdatedAt { get; init; }

    public static readonly Expression<Func<Lead, LeadResponse>> Projection = l => new LeadResponse
    {
        Id = l.Id,
        Name = l.Name,
        Company = l.Company,
        Email = l.Email,
        Phone = l.Phone,
        Source = l.Source,
        Status = l.Status,
        EstimatedValue = l.EstimatedValue,
        Notes = l.Notes,
        Owner = new Ref(l.OwnerId, l.Owner.Name),
        Customer = l.Customer == null ? null : new Ref(l.Customer.Id, l.Customer.Name),
        CreatedAt = l.CreatedAt,
        UpdatedAt = l.UpdatedAt,
    };
}

public record LeadInput(
    string? Name,
    string? Company,
    string? Email,
    string? Phone,
    LeadSource? Source,
    LeadStatus? Status,
    decimal? EstimatedValue,
    string? Notes,
    Guid? OwnerId);

public record LeadFilter(
    string? Search, QueryEnum<LeadStatus>? Status, QueryEnum<LeadSource>? Source, Guid? OwnerId);

public record ConvertLeadInput(bool CreateOpportunity, string? Title, decimal? Value, DateOnly? ExpectedCloseDate);

public record ConvertLeadResponse(Guid CustomerId, Guid? OpportunityId);
