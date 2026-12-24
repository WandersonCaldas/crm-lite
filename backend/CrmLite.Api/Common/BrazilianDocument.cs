namespace CrmLite.Api.Common;

/// <summary>Validação de CPF e CNPJ, incluindo o CNPJ alfanumérico.</summary>
public static class BrazilianDocument
{
    private static readonly int[] CnpjWeights = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

    /// <summary>Remove a pontuação usual e passa as letras para maiúsculas.</summary>
    public static string Normalize(string value) =>
        string.Concat(value.Where(c => c is not ('.' or '-' or '/') && !char.IsWhiteSpace(c))).ToUpperInvariant();

    public static bool IsValid(string document) => document.Length switch
    {
        11 => IsValidCpf(document),
        14 => IsValidCnpj(document),
        _ => false,
    };

    public static string CpfCheckDigits(string firstNine)
    {
        var first = CpfDigit(firstNine);
        return $"{first}{CpfDigit(firstNine + first)}";
    }

    public static string CnpjCheckDigits(string firstTwelve)
    {
        var first = CnpjDigit(firstTwelve);
        return $"{first}{CnpjDigit(firstTwelve + first)}";
    }

    private static bool IsValidCpf(string cpf) =>
        cpf.All(char.IsAsciiDigit) && !IsRepeated(cpf) && cpf[9..] == CpfCheckDigits(cpf[..9]);

    private static bool IsValidCnpj(string cnpj) =>
        cnpj[..12].All(c => char.IsAsciiDigit(c) || char.IsAsciiLetterUpper(c))
        && !IsRepeated(cnpj)
        && cnpj[12..] == CnpjCheckDigits(cnpj[..12]);

    private static bool IsRepeated(string value) => value.All(c => c == value[0]);

    private static int CpfDigit(string digits)
    {
        var sum = digits.Select((c, i) => (c - '0') * (digits.Length + 1 - i)).Sum();
        return ToCheckDigit(sum);
    }

    // No CNPJ alfanumérico cada caractere vale seu código ASCII menos 48; para os algarismos, nada muda.
    private static int CnpjDigit(string characters)
    {
        var weights = CnpjWeights[^characters.Length..];
        var sum = characters.Select((c, i) => (c - '0') * weights[i]).Sum();
        return ToCheckDigit(sum);
    }

    private static int ToCheckDigit(int sum) => sum % 11 < 2 ? 0 : 11 - sum % 11;
}
