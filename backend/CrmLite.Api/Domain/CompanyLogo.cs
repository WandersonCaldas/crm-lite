namespace CrmLite.Api.Domain;

/// <summary>Logo enviada pela empresa. Fica em tabela própria para não ser lida junto dos demais dados.</summary>
public class CompanyLogo
{
    public const int MaxBytes = 512 * 1024;

    public int Id { get; set; } = CompanyProfile.SingletonId;
    public required byte[] Content { get; set; }
    public required string ContentType { get; set; }

    /// <summary>Resumo do conteúdo. Faz parte do endereço da imagem, que assim pode ficar no cache do navegador.</summary>
    public required string Version { get; set; }
}
