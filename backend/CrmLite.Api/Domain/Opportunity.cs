namespace CrmLite.Api.Domain;

public class Opportunity : AuditedEntity
{
    public required string Title { get; set; }

    public Guid CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;

    public Guid? ContactId { get; set; }
    public Contact? Contact { get; set; }

    public Guid StageId { get; set; }
    public Stage Stage { get; set; } = null!;

    public decimal Value { get; set; }
    public DateOnly? ExpectedCloseDate { get; set; }
    public LeadSource? Source { get; set; }
    public string? Notes { get; set; }
    public string? LostReason { get; set; }

    public Guid OwnerId { get; set; }
    public User Owner { get; set; } = null!;

    /// <summary>Ordem dentro da coluna do Kanban.</summary>
    public int Position { get; set; }

    public DateTimeOffset? ClosedAt { get; set; }
    public DateTimeOffset StageChangedAt { get; set; }

    public List<Interaction> Interactions { get; set; } = [];

    /// <summary>Coloca a oportunidade em uma etapa, mantendo datas e motivo de perda coerentes com ela.</summary>
    public void EnterStage(Stage stage, string? lostReason, DateTimeOffset now)
    {
        StageId = stage.Id;
        Stage = stage;
        StageChangedAt = now;
        ClosedAt = stage.Kind == StageKind.Open ? null : now;
        LostReason = stage.Kind == StageKind.Lost ? lostReason : null;
    }
}
