using CrmLite.Api.Domain;

namespace CrmLite.Api.Features.Stages;

public record StageResponse(
    Guid Id, string Name, string Color, int Probability, StageKind Kind, int Position, int OpportunityCount);

/// <summary>Etapa resumida, embutida nas oportunidades.</summary>
public record StageSummary(Guid Id, string Name, string Color, StageKind Kind, int Probability);

public record StageInput(string? Name, string? Color, int? Probability);

public record ReorderStagesInput(List<Guid>? Ids);
