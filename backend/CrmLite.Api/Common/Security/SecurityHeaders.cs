namespace CrmLite.Api.Common.Security;

public static class SecurityHeaders
{
    private const string AppPolicy =
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
        + "font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; "
        + "frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

    // A página do Scalar usa script embutido e avaliação dinâmica.
    private const string ScalarPolicy =
        "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; "
        + "img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; "
        + "object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

    public static void UseSecurityHeaders(this WebApplication app) => app.Use((context, next) =>
    {
        // Em OnStarting porque o tratamento de exceções limpa os cabeçalhos já definidos.
        context.Response.OnStarting(() =>
        {
            var path = context.Request.Path;
            var headers = context.Response.Headers;

            headers.ContentSecurityPolicy = path.StartsWithSegments("/scalar") ? ScalarPolicy : AppPolicy;
            headers.XContentTypeOptions = "nosniff";
            headers["Referrer-Policy"] = "same-origin";
            headers["Permissions-Policy"] = "camera=(), geolocation=(), microphone=(), payment=(), usb=()";
            headers["Cross-Origin-Opener-Policy"] = "same-origin";

            // Só a logo define um cache próprio.
            if ((path.StartsWithSegments("/api") || path.StartsWithSegments("/health"))
                && (headers.CacheControl.Count == 0 || context.Response.StatusCode >= 400))
            {
                headers.CacheControl = "no-store";
            }

            return Task.CompletedTask;
        });

        return next();
    });
}
