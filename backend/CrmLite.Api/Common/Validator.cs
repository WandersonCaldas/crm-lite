using System.Net.Mail;

namespace CrmLite.Api.Common;

/// <summary>
/// Normaliza e valida os campos de entrada, acumulando as mensagens por campo.
/// Cada método devolve o valor pronto para gravar; <see cref="ThrowIfInvalid"/> encerra a validação.
/// </summary>
public class Validator
{
    public const decimal MaxMoney = 999_999_999_999.99m;

    private static readonly HashSet<string> States =
    [
        "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
        "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
    ];

    private readonly Dictionary<string, List<string>> errors = [];

    public void Add(string field, string message)
    {
        if (!errors.TryGetValue(field, out var messages))
        {
            errors[field] = messages = [];
        }

        messages.Add(message);
    }

    public void Check(bool condition, string field, string message)
    {
        if (!condition)
        {
            Add(field, message);
        }
    }

    public void ThrowIfInvalid()
    {
        if (errors.Count > 0)
        {
            throw new ApiException(StatusCodes.Status400BadRequest, "Verifique os campos informados.")
            {
                Errors = errors.ToDictionary(e => e.Key, e => e.Value.ToArray()),
            };
        }
    }

    public string Required(string field, string? value, int maxLength)
    {
        var text = Optional(field, value, maxLength);
        Check(text is not null, field, "Campo obrigatório.");
        return text ?? "";
    }

    /// <summary>Apara espaços e transforma texto vazio em null.</summary>
    public string? Optional(string field, string? value, int maxLength)
    {
        // O PostgreSQL não aceita o caractere nulo em colunas de texto.
        var text = value?.Replace("\0", "").Trim();
        if (string.IsNullOrEmpty(text))
        {
            return null;
        }

        Check(text.Length <= maxLength, field, $"Use no máximo {maxLength} caracteres.");
        return text;
    }

    public T Required<T>(string field, T? value) where T : struct
    {
        Check(value is not null, field, "Campo obrigatório.");
        return value.GetValueOrDefault();
    }

    public string? Email(string field, string? value)
    {
        var email = Optional(field, value, FieldLimits.Email)?.ToLowerInvariant();
        if (email is not null)
        {
            var valid = MailAddress.TryCreate(email, out var parsed)
                && parsed.Address == email
                && parsed.Host.Contains('.')
                && !email.Any(char.IsWhiteSpace);
            Check(valid, field, "Informe um e-mail válido.");
        }

        return email;
    }

    public string RequiredEmail(string field, string? value)
    {
        var email = Email(field, value);
        Check(email is not null, field, "Campo obrigatório.");
        return email ?? "";
    }

    public string? Phone(string field, string? value)
    {
        var text = Optional(field, value, 40);
        if (text is null)
        {
            return null;
        }

        var digits = string.Concat(text.Where(char.IsAsciiDigit));
        Check(digits.Length is >= 10 and <= 13, field, "Informe o telefone com DDD.");
        return digits;
    }

    public string? State(string field, string? value)
    {
        var state = Optional(field, value, 20)?.ToUpperInvariant();
        Check(state is null || States.Contains(state), field, "Informe a sigla de um estado válido.");
        return state;
    }

    public string? Document(string field, string? value)
    {
        var text = Optional(field, value, 30);
        if (text is null)
        {
            return null;
        }

        var document = BrazilianDocument.Normalize(text);
        Check(BrazilianDocument.IsValid(document), field, "Informe um CPF ou CNPJ válido.");
        return document;
    }

    public decimal? Money(string field, decimal? value)
    {
        if (value is null)
        {
            return null;
        }

        Check(value >= 0, field, "O valor não pode ser negativo.");
        Check(value <= MaxMoney, field, "O valor é alto demais.");
        return Math.Round(value.Value, 2, MidpointRounding.AwayFromZero);
    }

    public string Password(string field, string? value)
    {
        var password = value ?? "";
        Check(password.Length >= 10, field, "A senha deve ter pelo menos 10 caracteres.");
        Check(password.Length <= FieldLimits.Password, field, $"Use no máximo {FieldLimits.Password} caracteres.");
        return password;
    }
}
