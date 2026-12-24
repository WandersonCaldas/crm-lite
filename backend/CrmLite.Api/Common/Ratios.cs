namespace CrmLite.Api.Common;

/// <summary>Divisões que não existem quando não há base de cálculo.</summary>
public static class Ratios
{
    /// <summary>Proporção de 0 a 1, com quatro casas.</summary>
    public static decimal? Rate(int part, int total) => total == 0 ? null : Math.Round((decimal)part / total, 4);

    public static decimal? Average(decimal sum, int count) =>
        count == 0 ? null : Math.Round(sum / count, 2, MidpointRounding.AwayFromZero);
}
