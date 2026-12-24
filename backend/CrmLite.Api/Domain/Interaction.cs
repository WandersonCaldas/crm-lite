namespace CrmLite.Api.Domain;

public class Interaction : Entity
{
    public InteractionType Type { get; set; }
    public required string Content { get; set; }
    public DateTimeOffset OccurredAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }

    public Guid? CustomerId { get; set; }
    public Customer? Customer { get; set; }

    public Guid? LeadId { get; set; }
    public Lead? Lead { get; set; }

    public Guid? OpportunityId { get; set; }
    public Opportunity? Opportunity { get; set; }

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
}
