using System.Globalization;
using System.Text;

namespace CrmLite.Api.Common;

/// <summary>CSV no formato que o Excel em português abre direto: BOM, ponto e vírgula e vírgula decimal.</summary>
public class CsvBuilder
{
    private const char Separator = ';';
    private static readonly CultureInfo Culture = CultureInfo.GetCultureInfo("pt-BR");
    private static readonly char[] FormulaTriggers = ['=', '+', '-', '@', '\t', '\r'];
    private static readonly char[] SpecialCharacters = [Separator, '"', '\n', '\r'];

    private readonly StringBuilder content = new();

    public CsvBuilder(params string[] headers) => AddRow(headers);

    public CsvBuilder AddRow(params object?[] values)
    {
        content.AppendJoin(Separator, values.Select(Format)).Append("\r\n");
        return this;
    }

    public IResult ToFile(string fileName) => Results.File(
        [.. Encoding.UTF8.GetPreamble(), .. Encoding.UTF8.GetBytes(content.ToString())],
        "text/csv; charset=utf-8",
        fileName);

    private static string Format(object? value) => value switch
    {
        null => "",
        decimal number => number.ToString("0.00", Culture),
        int number => number.ToString(Culture),
        DateOnly date => date.ToString("dd/MM/yyyy", Culture),
        _ => FormatText(value.ToString() ?? ""),
    };

    private static string FormatText(string text)
    {
        // Impede que a planilha interprete dados digitados por terceiros como fórmula.
        if (text.Length > 0 && FormulaTriggers.Contains(text[0]))
        {
            text = "'" + text;
        }

        return text.IndexOfAny(SpecialCharacters) >= 0 ? $"\"{text.Replace("\"", "\"\"")}\"" : text;
    }
}
