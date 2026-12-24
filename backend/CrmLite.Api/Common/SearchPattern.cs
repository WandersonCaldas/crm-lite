namespace CrmLite.Api.Common;

/// <summary>Padrões de ILIKE "contém" com os curingas digitados pelo usuário escapados.</summary>
public static class SearchPattern
{
    public const string Escape = "\\";
    private const int MaxLength = 100;

    public static string? Contains(string? search)
    {
        var text = search?.Replace("\0", "").Trim();
        if (string.IsNullOrEmpty(text))
        {
            return null;
        }

        if (text.Length > MaxLength)
        {
            text = text[..MaxLength];
        }

        return $"%{text.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_")}%";
    }

    /// <summary>
    /// Versão para documento e telefone, gravados sem pontuação. Quando a busca não parece um
    /// número, devolve um padrão que não encontra nada, para não casar com qualquer registro.
    /// </summary>
    public static string ContainsCode(string? search)
    {
        var code = string.Concat((search ?? "").Where(char.IsAsciiLetterOrDigit)).ToUpperInvariant();
        return code.Any(char.IsAsciiDigit) && code.Length <= FieldLimits.Document ? $"%{code}%" : "";
    }
}
