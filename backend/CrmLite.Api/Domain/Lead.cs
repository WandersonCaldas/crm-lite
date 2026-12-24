namespace CrmLite.Api.Domain;

public class Lead : AuditedEntity
{
    public required string Name { get; set; }
    public string? Company { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public LeadSource Source { get; set; }
    public LeadStatus Status { get; set; }
    public decimal? EstimatedValue { get; set; }
    public string? Notes { get; set; }

    public Guid OwnerId { get; set; }
    public User Owner { get; set; } = null!;

    /// <summary>Cliente gerado pela conversão.</summary>
    public Guid? CustomerId { get; set; }
    public Customer? Customer { get; set; }
}
