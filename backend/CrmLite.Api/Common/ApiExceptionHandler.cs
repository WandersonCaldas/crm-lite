using System.Text.Json;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace CrmLite.Api.Common;

public class ApiExceptionHandler(ILogger<ApiExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        if (exception is OperationCanceledException && context.RequestAborted.IsCancellationRequested)
        {
            return true;
        }

        var error = Translate(exception);
        if (error is null)
        {
            logger.LogError(exception, "Erro não tratado em {Method} {Path}", context.Request.Method, context.Request.Path);
            error = new ApiException(StatusCodes.Status500InternalServerError, Problems.DefaultDetail(500));
        }

        await Problems.Create(error.StatusCode, error.Message, error.Errors).ExecuteAsync(context);
        return true;
    }

    private static ApiException? Translate(Exception exception) => exception switch
    {
        ApiException known => known,
        BadHttpRequestException { InnerException: JsonException json } => InvalidJson(json),
        BadHttpRequestException bad => new ApiException(bad.StatusCode, Problems.DefaultDetail(bad.StatusCode)),
        DbUpdateConcurrencyException => ApiException.Conflict("O registro foi alterado ou excluído por outra pessoa. Recarregue e tente de novo."),
        DbUpdateException { InnerException: PostgresException postgres } => Translate(postgres),
        PostgresException postgres => Translate(postgres),
        _ => null,
    };

    // Rede de segurança para corridas: as regras são verificadas antes, nos endpoints.
    private static ApiException? Translate(PostgresException exception) => exception.SqlState switch
    {
        PostgresErrorCodes.UniqueViolation => ApiException.Conflict("Já existe um registro com estes dados."),
        PostgresErrorCodes.ForeignKeyViolation => ApiException.Conflict("O registro está vinculado a outro que foi excluído ou ainda está em uso."),
        _ => null,
    };

    private static ApiException InvalidJson(JsonException exception)
    {
        const string message = "Valor inválido.";
        var field = exception.Path?.TrimStart('$', '.');

        return new ApiException(StatusCodes.Status400BadRequest, "O corpo da requisição não é válido.")
        {
            Errors = string.IsNullOrEmpty(field) ? null : new Dictionary<string, string[]> { [field] = [message] },
        };
    }
}
