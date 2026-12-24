using System.Linq.Expressions;
using CrmLite.Api.Common;
using CrmLite.Api.Domain;

namespace CrmLite.Api.Features.Tasks;

public record TaskResponse
{
    public required Guid Id { get; init; }
    public required string Title { get; init; }
    public string? Description { get; init; }
    public DateOnly? DueDate { get; init; }
    public DateTimeOffset? RemindAt { get; init; }
    public required TaskPriority Priority { get; init; }
    public required bool IsDone { get; init; }
    public DateTimeOffset? CompletedAt { get; init; }
    public Ref? Customer { get; init; }
    public Ref? Lead { get; init; }
    public Ref? Opportunity { get; init; }
    public required Ref Owner { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }

    public static readonly Expression<Func<TaskItem, TaskResponse>> Projection = t => new TaskResponse
    {
        Id = t.Id,
        Title = t.Title,
        Description = t.Description,
        DueDate = t.DueDate,
        RemindAt = t.RemindAt,
        Priority = t.Priority,
        IsDone = t.IsDone,
        CompletedAt = t.CompletedAt,
        Customer = t.Customer == null ? null : new Ref(t.Customer.Id, t.Customer.Name),
        Lead = t.Lead == null ? null : new Ref(t.Lead.Id, t.Lead.Name),
        Opportunity = t.Opportunity == null ? null : new Ref(t.Opportunity.Id, t.Opportunity.Title),
        Owner = new Ref(t.OwnerId, t.Owner.Name),
        CreatedAt = t.CreatedAt,
    };
}

public record TaskInput(
    string? Title,
    string? Description,
    DateOnly? DueDate,
    DateTimeOffset? RemindAt,
    TaskPriority? Priority,
    Guid? CustomerId,
    Guid? LeadId,
    Guid? OpportunityId,
    Guid? OwnerId);

public record ToggleTaskInput(bool? IsDone);

public enum TaskView { Open, Today, Overdue, Upcoming, Done }

public record TaskFilter(
    QueryEnum<TaskView>? View, string? Search, Guid? OwnerId, Guid? CustomerId, Guid? LeadId, Guid? OpportunityId);

public record TaskCounts(int Open, int Today, int Overdue, int Upcoming);
