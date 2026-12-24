namespace CrmLite.Api.Domain;

public class Contact : Entity
{
    public Guid CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;

    public required string Name { get; set; }
    public string? Position { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public bool IsPrimary { get; set; }
}
