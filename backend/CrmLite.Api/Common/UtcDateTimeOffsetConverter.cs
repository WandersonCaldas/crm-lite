using System.Text.Json;
using System.Text.Json.Serialization;

namespace CrmLite.Api.Common;

/// <summary>Converte para UTC tudo que entra: o Npgsql só grava timestamptz com deslocamento zero.</summary>
public class UtcDateTimeOffsetConverter : JsonConverter<DateTimeOffset>
{
    public override DateTimeOffset Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options) =>
        reader.GetDateTimeOffset().ToUniversalTime();

    public override void Write(Utf8JsonWriter writer, DateTimeOffset value, JsonSerializerOptions options) =>
        writer.WriteStringValue(value.UtcDateTime);
}
