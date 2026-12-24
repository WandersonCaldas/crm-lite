using System.Diagnostics.CodeAnalysis;

namespace CrmLite.Api.Common;

/// <summary>
/// Enum recebido na query string sem diferenciar maiúsculas (o binding padrão diferencia) e sem
/// aceitar números.
/// </summary>
public readonly record struct QueryEnum<T>(T Value) : IParsable<QueryEnum<T>> where T : struct, Enum
{
    public static QueryEnum<T> Parse(string s, IFormatProvider? provider) =>
        TryParse(s, provider, out var result) ? result : throw new FormatException($"Valor inválido: {s}");

    public static bool TryParse([NotNullWhen(true)] string? s, IFormatProvider? provider, out QueryEnum<T> result)
    {
        var name = Enum.GetNames<T>().FirstOrDefault(n => n.Equals(s, StringComparison.OrdinalIgnoreCase));
        result = name is null ? default : new QueryEnum<T>(Enum.Parse<T>(name));
        return name is not null;
    }
}
