namespace CrmLite.Api.Domain;

public class Customer : AuditedEntity
{
    public CustomerType Type { get; set; }
    public required string Name { get; set; }
    public string? TradeName { get; set; }

    /// <summary>CPF ou CNPJ sem pontuação.</summary>
    public string? Document { get; set; }

    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? City { get; set; }
    public string? State { get; set; }
    public string? Segment { get; set; }
    public bool IsActive { get; set; } = true;
    public string? Notes { get; set; }

    public Guid OwnerId { get; set; }
    public User Owner { get; set; } = null!;

    public List<Contact> Contacts { get; set; } = [];
    public List<Opportunity> Opportunities { get; set; } = [];
    public List<Interaction> Interactions { get; set; } = [];
}
