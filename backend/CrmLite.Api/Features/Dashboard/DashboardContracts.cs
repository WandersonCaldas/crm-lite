using CrmLite.Api.Common;
using CrmLite.Api.Features.Appointments;
using CrmLite.Api.Features.Interactions;
using CrmLite.Api.Features.Opportunities;
using CrmLite.Api.Features.Tasks;

namespace CrmLite.Api.Features.Dashboard;

public record DashboardResponse
{
    public required decimal OpenValue { get; init; }
    public required int OpenCount { get; init; }

    /// <summary>Soma dos valores em aberto ponderados pela probabilidade da etapa.</summary>
    public required decimal WeightedForecast { get; init; }

    public required decimal WonValueMonth { get; init; }
    public required int WonCountMonth { get; init; }
    public required decimal WonValuePrevMonth { get; init; }
    public required decimal? ConversionRate { get; init; }
    public required decimal? AverageTicket { get; init; }
    public required int NewLeadsMonth { get; init; }
    public required int NewLeadsPrevMonth { get; init; }
    public required List<FunnelStage> Funnel { get; init; }
    public required List<MonthTotal> WonByMonth { get; init; }
    public required List<StaleOpportunity> Stale { get; init; }
    public required List<OpportunityResponse> ClosingSoon { get; init; }
    public required List<TaskResponse> TodayTasks { get; init; }
    public required List<AppointmentResponse> TodayAppointments { get; init; }
    public required List<InteractionResponse> RecentInteractions { get; init; }
}

public record FunnelStage(Guid StageId, string Name, string Color, int Count, decimal Value);

public record MonthTotal(string Month, decimal Value, int Count);

public record StaleOpportunity(Guid Id, string Title, Ref Customer, decimal Value, int DaysIdle);
