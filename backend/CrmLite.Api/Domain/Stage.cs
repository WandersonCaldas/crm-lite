namespace CrmLite.Api.Domain;

public class Stage : Entity
{
    public static readonly string[] Colors = ["slate", "blue", "violet", "amber", "orange", "teal", "green", "red"];

    public required string Name { get; set; }
    public required string Color { get; set; }
    public int Probability { get; set; }
    public StageKind Kind { get; set; } = StageKind.Open;
    public int Position { get; set; }

    public static List<Stage> CreateDefaults() =>
    [
        new() { Name = "Prospecção", Color = "slate", Probability = 10, Position = 0 },
        new() { Name = "Qualificação", Color = "blue", Probability = 25, Position = 1 },
        new() { Name = "Proposta", Color = "violet", Probability = 50, Position = 2 },
        new() { Name = "Negociação", Color = "amber", Probability = 75, Position = 3 },
        new() { Name = "Ganho", Color = "green", Probability = 100, Kind = StageKind.Won, Position = 4 },
        new() { Name = "Perdido", Color = "red", Probability = 0, Kind = StageKind.Lost, Position = 5 },
    ];
}
