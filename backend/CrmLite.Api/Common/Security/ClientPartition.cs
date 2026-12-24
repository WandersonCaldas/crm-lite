using System.Net;

namespace CrmLite.Api.Common.Security;

/// <summary>Chave que identifica a origem de uma requisição no limite de tentativas.</summary>
public static class ClientPartition
{
    private const int NetworkBytes = 8;

    /// <summary>
    /// Em IPv6 agrupa pela rede /64: é o que cada assinante recebe, e contar por endereço deixaria
    /// contornar o limite apenas trocando de IP dentro da própria rede.
    /// </summary>
    public static string For(IPAddress? address)
    {
        if (address is null)
        {
            return "desconhecido";
        }

        if (address.IsIPv4MappedToIPv6)
        {
            address = address.MapToIPv4();
        }

        var bytes = address.GetAddressBytes();
        return bytes.Length == 4 ? address.ToString() : Convert.ToHexString(bytes, 0, NetworkBytes);
    }
}
