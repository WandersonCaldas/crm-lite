using System.Linq.Expressions;
using CrmLite.Api.Common;
using CrmLite.Api.Domain;

namespace CrmLite.Api.Features.Appointments;

public record AppointmentResponse
{
    public required Guid Id { get; init; }
    public required string Title { get; init; }
    public string? Description { get; init; }
    public required AppointmentType Type { get; init; }
    public required DateTimeOffset StartsAt { get; init; }
    public required DateTimeOffset EndsAt { get; init; }
    public string? Location { get; init; }
    public Ref? Customer { get; init; }
    public Ref? Opportunity { get; init; }
    public required Ref Owner { get; init; }

    public static readonly Expression<Func<Appointment, AppointmentResponse>> Projection = a => new AppointmentResponse
    {
        Id = a.Id,
        Title = a.Title,
        Description = a.Description,
        Type = a.Type,
        StartsAt = a.StartsAt,
        EndsAt = a.EndsAt,
        Location = a.Location,
        Customer = a.Customer == null ? null : new Ref(a.Customer.Id, a.Customer.Name),
        Opportunity = a.Opportunity == null ? null : new Ref(a.Opportunity.Id, a.Opportunity.Title),
        Owner = new Ref(a.OwnerId, a.Owner.Name),
    };
}

public record AppointmentInput(
    string? Title,
    string? Description,
    AppointmentType? Type,
    DateTimeOffset? StartsAt,
    DateTimeOffset? EndsAt,
    string? Location,
    Guid? CustomerId,
    Guid? OpportunityId,
    Guid? OwnerId);

public record AppointmentFilter(
    DateTimeOffset? From, DateTimeOffset? To, Guid? OwnerId, Guid? CustomerId, Guid? OpportunityId);
