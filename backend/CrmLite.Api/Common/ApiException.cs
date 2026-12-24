namespace CrmLite.Api.Common;

/// <summary>Erro esperado, convertido em ProblemDetails pelo <see cref="ApiExceptionHandler"/>.</summary>
public class ApiException(int statusCode, string detail) : Exception(detail)
{
    public int StatusCode { get; } = statusCode;

    /// <summary>Mensagens por campo do corpo da requisição (camelCase).</summary>
    public IDictionary<string, string[]>? Errors { get; init; }

    public static ApiException NotFound(string detail = "Registro não encontrado.") =>
        new(StatusCodes.Status404NotFound, detail);

    public static ApiException BadRequest(string detail) => new(StatusCodes.Status400BadRequest, detail);

    public static ApiException Forbidden(string detail) => new(StatusCodes.Status403Forbidden, detail);

    public static ApiException Conflict(string detail, string? field = null) =>
        new(StatusCodes.Status409Conflict, detail)
        {
            Errors = field is null ? null : new Dictionary<string, string[]> { [field] = [detail] },
        };
}
