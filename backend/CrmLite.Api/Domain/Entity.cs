namespace CrmLite.Api.Domain;

public abstract class Entity
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
}

/// <summary>Entidade cujas datas de criação e alteração são preenchidas pelo DbContext ao salvar.</summary>
public abstract class AuditedEntity : Entity
{
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
