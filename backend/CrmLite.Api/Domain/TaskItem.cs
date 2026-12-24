namespace CrmLite.Api.Domain;

public class TaskItem : AuditedEntity
{
    public required string Title { get; set; }
    public string? Description { get; set; }
    public DateOnly? DueDate { get; set; }
    public DateTimeOffset? RemindAt { get; set; }
    public TaskPriority Priority { get; set; } = TaskPriority.Normal;
    public bool IsDone { get; set; }
    public DateTimeOffset? CompletedAt { get; set; }

    public Guid? CustomerId { get; set; }
    public Customer? Customer { get; set; }

    public Guid? LeadId { get; set; }
    public Lead? Lead { get; set; }

    public Guid? OpportunityId { get; set; }
    public Opportunity? Opportunity { get; set; }

    public Guid OwnerId { get; set; }
    public User Owner { get; set; } = null!;
}
