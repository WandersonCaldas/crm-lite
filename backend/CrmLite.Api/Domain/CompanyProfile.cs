namespace CrmLite.Api.Domain;

/// <summary>Dados da empresa dona da instalação. Existe uma única linha, com Id fixo.</summary>
public class CompanyProfile
{
    public const int SingletonId = 1;

    public int Id { get; set; } = SingletonId;
    public required string Name { get; set; }
    public string? Document { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? City { get; set; }
    public string? State { get; set; }
}
