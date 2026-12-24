using CrmLite.Api.Common;

namespace CrmLite.Tests;

public class BrazilianDocumentTests
{
    [Theory]
    [InlineData("529.982.247-25")]
    [InlineData("11.222.333/0001-81")]
    [InlineData("12.ABC.345/01DE-35")] // Exemplo divulgado pela Receita Federal para o CNPJ alfanumérico.
    [InlineData("12abc34501de35")]
    public void Accepts_valid_documents(string document) =>
        Assert.True(BrazilianDocument.IsValid(BrazilianDocument.Normalize(document)));

    [Theory]
    [InlineData("529.982.247-24")]
    [InlineData("111.111.111-11")]
    [InlineData("5299822472A")]
    [InlineData("11.222.333/0001-80")]
    [InlineData("00.000.000/0000-00")]
    [InlineData("12.ABC.345/01DE-36")]
    [InlineData("12ABC34501DE3A")]
    [InlineData("123")]
    [InlineData("")]
    public void Rejects_invalid_documents(string document) =>
        Assert.False(BrazilianDocument.IsValid(BrazilianDocument.Normalize(document)));
}
