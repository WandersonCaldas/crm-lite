using System.Linq.Expressions;
using CrmLite.Api.Common;
using CrmLite.Api.Domain;

namespace CrmLite.Api.Features.Interactions;

public record InteractionResponse
{
    public required Guid Id { get; init; }
    public required InteractionType Type { get; init; }
    public required string Content { get; init; }
    public required DateTimeOffset OccurredAt { get; init; }
    public Ref? Customer { get; init; }
    public Ref? Lead { get; init; }
    public Ref? Opportunity { get; init; }
    public required Ref User { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }

    public static readonly Expression<Func<Interaction, InteractionResponse>> Projection = i => new InteractionResponse
    {
        Id = i.Id,
        Type = i.Type,
        Content = i.Content,
        OccurredAt = i.OccurredAt,
        Customer = i.Customer == null ? null : new Ref(i.Customer.Id, i.Customer.Name),
        Lead = i.Lead == null ? null : new Ref(i.Lead.Id, i.Lead.Name),
        Opportunity = i.Opportunity == null ? null : new Ref(i.Opportunity.Id, i.Opportunity.Title),
        User = new Ref(i.UserId, i.User.Name),
        CreatedAt = i.CreatedAt,
    };
}

public record CreateInteractionInput(
    InteractionType? Type, string? Content, DateTimeOffset? OccurredAt, Guid? CustomerId, Guid? LeadId, Guid? OpportunityId);

public record UpdateInteractionInput(InteractionType? Type, string? Content, DateTimeOffset? OccurredAt);

public record InteractionFilter(
    Guid? CustomerId, Guid? LeadId, Guid? OpportunityId, QueryEnum<InteractionType>? Type);
