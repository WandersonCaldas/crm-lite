using CrmLite.Api.Common;
using CrmLite.Api.Domain;

namespace CrmLite.Api.Features.Reports;

public record SalesReport
{
    public required DateOnly From { get; init; }
    public required DateOnly To { get; init; }
    public required decimal WonValue { get; init; }
    public required int WonCount { get; init; }
    public required decimal LostValue { get; init; }
    public required int LostCount { get; init; }
    public required int CreatedCount { get; init; }
    public required decimal CreatedValue { get; init; }
    public required decimal? WinRate { get; init; }
    public required decimal? AverageTicket { get; init; }
    public required double? AverageCycleDays { get; init; }
    public required List<MonthSales> ByMonth { get; init; }
    public required List<OwnerSales> ByOwner { get; init; }
    public required List<SourceSales> BySource { get; init; }
    public required List<LostReasonTotal> LostReasons { get; init; }
    public required List<CustomerSales> TopCustomers { get; init; }
}

public record MonthSales(string Month, decimal WonValue, int WonCount, int LostCount);

public record OwnerSales(Ref Owner, decimal WonValue, int WonCount, int LostCount, decimal OpenValue, decimal? WinRate);

/// <summary>Leads criados no período (e quantos deles viraram clientes) e vendas ganhas no período.</summary>
public record SourceSales(LeadSource Source, int Leads, int Converted, decimal WonValue);

public record LostReasonTotal(string Reason, int Count, decimal Value);

public record CustomerSales(Ref Customer, decimal WonValue, int WonCount);
