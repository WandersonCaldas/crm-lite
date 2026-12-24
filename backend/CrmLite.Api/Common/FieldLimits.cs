namespace CrmLite.Api.Common;

/// <summary>Tamanhos máximos, usados tanto na validação quanto nas colunas do banco.</summary>
public static class FieldLimits
{
    public const int Name = 160;
    public const int ShortText = 100;
    public const int Email = 254;
    public const int Phone = 13;
    public const int Document = 14;
    public const int State = 2;
    public const int Address = 250;
    public const int LostReason = 300;
    public const int Notes = 4000;
    public const int Password = 128;
    public const int StageName = 40;
}
