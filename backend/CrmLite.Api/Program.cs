using System.Text.Json.Serialization;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Hosting;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Features;

const long maxRequestBodySize = 1024 * 1024;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(kestrel =>
{
    kestrel.AddServerHeader = false;
    kestrel.Limits.MaxRequestBodySize = maxRequestBodySize;
});

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<AppClock>();
builder.Services.AddDatabase(builder.Configuration);
builder.Services.AddSecurity(builder.Configuration);
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ApiExceptionHandler>();
builder.Services.AddResponseCompression();
builder.Services.AddApiDocumentation();
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false));
    options.SerializerOptions.Converters.Add(new UtcDateTimeOffsetConverter());
});

// Sem isto, corpo e parâmetros inválidos só viram exceção (e ProblemDetails) em Development.
builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = true);

var app = builder.Build();

if (PasswordResetCommand.Matches(args))
{
    return await PasswordResetCommand.RunAsync(app.Services, args, Console.Out);
}

app.UseReverseProxy();
app.UseSecurityHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages(context =>
    Problems.Create(context.HttpContext.Response.StatusCode).ExecuteAsync(context.HttpContext));

// Respostas da API ficam sem compressão: misturar segredo e dado do usuário abre espaço para BREACH.
app.UseWhen(context => !context.Request.Path.StartsWithSegments("/api"), site => site.UseResponseCompression());

app.UseSpaFiles();
app.UseCsrfHeader();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapApiDocumentation();
app.MapFeatures();
app.MapSpaFallback();

await app.MigrateDatabaseAsync();
await app.RunAsync();
return 0;
