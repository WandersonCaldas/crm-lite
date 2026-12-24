using CrmLite.Api.Domain;

namespace CrmLite.Api.Common;

/// <summary>Nomes em português usados nas exportações.</summary>
public static class Labels
{
    public static string Of(CustomerType type) => type == CustomerType.Company ? "Empresa" : "Pessoa";

    public static string Of(StageKind kind) => kind switch
    {
        StageKind.Won => "Ganha",
        StageKind.Lost => "Perdida",
        _ => "Aberta",
    };

    public static string Of(LeadSource? source) => source switch
    {
        null => "",
        LeadSource.Website => "Site",
        LeadSource.Referral => "Indicação",
        LeadSource.Event => "Evento",
        LeadSource.ColdCall => "Prospecção ativa",
        LeadSource.Other => "Outra",
        _ => source.Value.ToString(),
    };
}
