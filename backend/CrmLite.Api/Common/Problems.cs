namespace CrmLite.Api.Common;

/// <summary>Monta respostas ProblemDetails com textos em português.</summary>
public static class Problems
{
    public static IResult Create(int statusCode, string? detail = null, IDictionary<string, string[]>? errors = null) =>
        Results.Problem(
            statusCode: statusCode,
            title: Title(statusCode),
            detail: detail ?? DefaultDetail(statusCode),
            extensions: errors is null ? null : new Dictionary<string, object?> { ["errors"] = errors });

    public static string DefaultDetail(int statusCode) => statusCode switch
    {
        400 => "A requisição não é válida.",
        401 => "Entre na sua conta para continuar.",
        403 => "Você não tem permissão para realizar esta ação.",
        404 => "Recurso não encontrado.",
        405 => "Método não permitido para este recurso.",
        413 => "O conteúdo enviado é grande demais.",
        415 => "Envie o conteúdo no formato JSON.",
        429 => "Muitas tentativas. Aguarde um minuto e tente de novo.",
        _ => "Ocorreu um erro inesperado. Tente novamente em instantes.",
    };

    private static string Title(int statusCode) => statusCode switch
    {
        400 => "Requisição inválida",
        401 => "Não autenticado",
        403 => "Acesso negado",
        404 => "Não encontrado",
        405 => "Método não permitido",
        409 => "Conflito",
        413 => "Conteúdo muito grande",
        415 => "Formato não suportado",
        429 => "Muitas requisições",
        _ => "Erro interno",
    };
}
