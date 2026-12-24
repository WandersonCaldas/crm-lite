using Microsoft.OpenApi;
using Scalar.AspNetCore;

namespace CrmLite.Api.Common.Hosting;

public static class OpenApiSetup
{
    public static void AddApiDocumentation(this IServiceCollection services) => services.AddOpenApi(options =>
    {
        options.AddDocumentTransformer((document, _, _) =>
        {
            document.Info = new OpenApiInfo
            {
                Title = "CRM Lite",
                Version = "v1",
                Description = "API do CRM Lite. A autenticação usa o cookie emitido por /api/auth/login.",
            };
            return Task.CompletedTask;
        });

        // O conversor próprio de datas esconde o tipo do gerador de esquemas.
        options.AddSchemaTransformer((schema, context, _) =>
        {
            if (context.JsonTypeInfo.Type == typeof(DateTimeOffset))
            {
                schema.Type = JsonSchemaType.String;
            }
            else if (context.JsonTypeInfo.Type == typeof(DateTimeOffset?))
            {
                schema.Type = JsonSchemaType.String | JsonSchemaType.Null;
            }

            return Task.CompletedTask;
        });

        options.AddOperationTransformer((operation, context, _) =>
        {
            if (context.Description.HttpMethod is not "GET")
            {
                operation.Parameters ??= [];
                operation.Parameters.Add(new OpenApiParameter
                {
                    Name = "X-CRM",
                    In = ParameterLocation.Header,
                    Required = true,
                    Description = "Obrigatório em toda escrita.",
                    Schema = new OpenApiSchema { Type = JsonSchemaType.String, Default = "1" },
                });
            }

            return Task.CompletedTask;
        });
    });

    public static void MapApiDocumentation(this WebApplication app)
    {
        if (!app.Configuration.GetValue("Scalar:Enabled", app.Environment.IsDevelopment()))
        {
            return;
        }

        app.MapOpenApi().AllowAnonymous();
        app.MapScalarApiReference(options => options
            .WithTitle("CRM Lite – API")
            .DisableDefaultFonts()).AllowAnonymous();
    }
}
