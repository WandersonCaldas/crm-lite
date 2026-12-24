using System.Linq.Expressions;
using CrmLite.Api.Common;
using CrmLite.Api.Domain;
using CrmLite.Api.Features.Stages;

namespace CrmLite.Api.Features.Opportunities;

public record OpportunityResponse
{
    public required Guid Id { get; init; }
    public required string Title { get; init; }
    public required Ref Customer { get; init; }
    public Ref? Contact { get; init; }
    public required StageSummary Stage { get; init; }
    public required decimal Value { get; init; }
    public DateOnly? ExpectedCloseDate { get; init; }
    public LeadSource? Source { get; init; }
    public string? Notes { get; init; }
    public string? LostReason { get; init; }
    public required Ref Owner { get; init; }
    public required int Position { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }
    public required DateTimeOffset UpdatedAt { get; init; }
    public DateTimeOffset? ClosedAt { get; init; }
    public required DateTimeOffset StageChangedAt { get; init; }

    public static readonly Expression<Func<Opportunity, OpportunityResponse>> Projection = o => new OpportunityResponse
    {
        Id = o.Id,
        Title = o.Title,
        Customer = new Ref(o.CustomerId, o.Customer.Name),
        Contact = o.Contact == null ? null : new Ref(o.Contact.Id, o.Contact.Name),
        Stage = new StageSummary(o.StageId, o.Stage.Name, o.Stage.Color, o.Stage.Kind, o.Stage.Probability),
        Value = o.Value,
        ExpectedCloseDate = o.ExpectedCloseDate,
        Source = o.Source,
        Notes = o.Notes,
        LostReason = o.LostReason,
        Owner = new Ref(o.OwnerId, o.Owner.Name),
        Position = o.Position,
        CreatedAt = o.CreatedAt,
        UpdatedAt = o.UpdatedAt,
        ClosedAt = o.ClosedAt,
        StageChangedAt = o.StageChangedAt,
    };
}

public record OpportunityInput(
    string? Title,
    Guid? CustomerId,
    Guid? ContactId,
    Guid? StageId,
    decimal? Value,
    DateOnly? ExpectedCloseDate,
    LeadSource? Source,
    string? Notes,
    string? LostReason,
    Guid? OwnerId);

public record OpportunityFilter(
    string? Search, Guid? StageId, QueryEnum<StageKind>? Kind, Guid? OwnerId, Guid? CustomerId);

public record MoveOpportunityInput(Guid? StageId, int? Index, string? LostReason);

public record BoardColumn(
    Guid Id,
    string Name,
    string Color,
    int Probability,
    StageKind Kind,
    int Position,
    int Count,
    decimal Total,
    List<OpportunityResponse> Items);

public record BoardResponse(List<BoardColumn> Stages);
