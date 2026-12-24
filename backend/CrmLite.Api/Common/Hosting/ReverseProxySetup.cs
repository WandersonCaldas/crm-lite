using Microsoft.AspNetCore.HttpOverrides;
using IPNetwork = System.Net.IPNetwork;

namespace CrmLite.Api.Common.Hosting;

public static class ReverseProxySetup
{
    // Loopback e redes privadas, onde ficam os proxies de uma instalação típica com Docker.
    private static readonly string[] PrivateNetworks =
        ["127.0.0.0/8", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "::1/128", "fc00::/7"];

    /// <summary>
    /// Com ReverseProxy:Enabled, confia no IP e no protocolo informados pelo proxy. As redes aceitas
    /// podem ser restringidas em ReverseProxy:KnownNetworks.
    /// </summary>
    public static void UseReverseProxy(this WebApplication app)
    {
        if (!app.Configuration.GetValue<bool>("ReverseProxy:Enabled"))
        {
            return;
        }

        var options = new ForwardedHeadersOptions
        {
            ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto,
        };

        options.KnownProxies.Clear();
        options.KnownIPNetworks.Clear();

        var networks = app.Configuration.GetSection("ReverseProxy:KnownNetworks").Get<string[]>();
        foreach (var network in networks is { Length: > 0 } ? networks : PrivateNetworks)
        {
            options.KnownIPNetworks.Add(IPNetwork.Parse(network));
        }

        app.UseForwardedHeaders(options);
    }
}
