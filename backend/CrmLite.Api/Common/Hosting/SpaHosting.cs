using Microsoft.AspNetCore.StaticFiles;

namespace CrmLite.Api.Common.Hosting;

/// <summary>Serve a interface compilada pelo Vite em wwwroot.</summary>
public static class SpaHosting
{
    private static readonly string[] ServerPrefixes = ["api", "scalar", "openapi", "health"];

    public static void UseSpaFiles(this WebApplication app) => app.UseStaticFiles(CreateOptions());

    public static void MapSpaFallback(this WebApplication app)
    {
        foreach (var prefix in ServerPrefixes)
        {
            MapNotFound(app, $"/{prefix}/{{**path}}");
        }

        // A rota da interface ignora caminhos com extensão; arquivos inexistentes caem aqui.
        MapNotFound(app, "/{**path}");

        app.MapFallbackToFile("index.html", CreateOptions()).AllowAnonymous();
    }

    private static void MapNotFound(WebApplication app, string pattern) =>
        app.MapFallback(pattern, () => Problems.Create(StatusCodes.Status404NotFound)).AllowAnonymous();

    private static StaticFileOptions CreateOptions()
    {
        var contentTypes = new FileExtensionContentTypeProvider();
        contentTypes.Mappings[".webmanifest"] = "application/manifest+json";

        return new StaticFileOptions
        {
            ContentTypeProvider = contentTypes,
            OnPrepareResponse = context =>
            {
                // Só os arquivos de /assets têm hash no nome; os demais são revalidados a cada acesso.
                var isHashed = context.Context.Request.Path.StartsWithSegments("/assets");
                context.Context.Response.Headers.CacheControl =
                    isHashed ? "public, max-age=31536000, immutable" : "no-cache";
            },
        };
    }
}
