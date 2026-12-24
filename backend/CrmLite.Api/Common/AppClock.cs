namespace CrmLite.Api.Common;

/// <summary>Relógio da aplicação: instantes em UTC e datas no fuso configurado em App:TimeZone.</summary>
public class AppClock(TimeProvider timeProvider, IConfiguration configuration)
{
    private readonly TimeZoneInfo timeZone =
        TimeZoneInfo.FindSystemTimeZoneById(configuration["App:TimeZone"] ?? "America/Sao_Paulo");

    public DateTimeOffset Now => timeProvider.GetUtcNow();

    public DateOnly Today => ToLocalDate(Now);

    public DateOnly CurrentMonth => FirstDayOfMonth(Today);

    public DateOnly ToLocalDate(DateTimeOffset instant) => DateOnly.FromDateTime(ToLocal(instant).DateTime);

    public DateTimeOffset ToLocal(DateTimeOffset instant) => TimeZoneInfo.ConvertTime(instant, timeZone);

    /// <summary>Instante UTC em que o dia começa no fuso da aplicação.</summary>
    public DateTimeOffset StartOf(DateOnly date) => At(date, TimeOnly.MinValue);

    public DateTimeOffset At(DateOnly date, TimeOnly time)
    {
        var local = date.ToDateTime(time);
        while (timeZone.IsInvalidTime(local))
        {
            // Hora pulada pelo início do horário de verão.
            local = local.AddMinutes(30);
        }

        return new DateTimeOffset(local, timeZone.GetUtcOffset(local)).ToUniversalTime();
    }

    public static DateOnly FirstDayOfMonth(DateOnly date) => new(date.Year, date.Month, 1);

    public static string MonthKey(DateOnly date) => $"{date.Year:0000}-{date.Month:00}";
}
