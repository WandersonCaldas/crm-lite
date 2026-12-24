namespace CrmLite.Api.Domain;

public class Appointment : AuditedEntity
{
    public required string Title { get; set; }
    public string? Description { get; set; }
    public AppointmentType Type { get; set; }
    public DateTimeOffset StartsAt { get; set; }
    public DateTimeOffset EndsAt { get; set; }
    public string? Location { get; set; }

    public Guid? CustomerId { get; set; }
    public Customer? Customer { get; set; }

    public Guid? OpportunityId { get; set; }
    public Opportunity? Opportunity { get; set; }

    public Guid OwnerId { get; set; }
    public User Owner { get; set; } = null!;
}
