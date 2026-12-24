using System.Net.Sockets;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace CrmLite.Api.Data;

public static class DatabaseSetup
{
    private const int MaxAttempts = 30;
    private static readonly TimeSpan RetryDelay = TimeSpan.FromSeconds(2);

    public static void AddDatabase(this IServiceCollection services, IConfiguration configuration) =>
        services.AddDbContext<CrmDbContext>(options => options.UseNpgsql(BuildConnectionString(configuration)));

    /// <summary>Aplica as migrations, esperando o banco ficar disponível quando os dois sobem juntos.</summary>
    public static async Task MigrateDatabaseAsync(this WebApplication app)
    {
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                await using var scope = app.Services.CreateAsyncScope();
                await scope.ServiceProvider.GetRequiredService<CrmDbContext>().Database.MigrateAsync();
                return;
            }
            catch (Exception exception) when (attempt < MaxAttempts && IsUnavailable(exception))
            {
                app.Logger.LogWarning("Banco de dados indisponível (tentativa {Attempt} de {MaxAttempts}): {Message}",
                    attempt, MaxAttempts, exception.Message);
                await Task.Delay(RetryDelay, app.Lifetime.ApplicationStopping);
            }
        }
    }

    /// <summary>Usa ConnectionStrings:Default ou, na falta dela, as chaves Database:*.</summary>
    private static string BuildConnectionString(IConfiguration configuration)
    {
        if (configuration.GetConnectionString("Default") is { Length: > 0 } connectionString)
        {
            return connectionString;
        }

        var database = configuration.GetSection("Database");
        var passwordFile = database["PasswordFile"];

        return new NpgsqlConnectionStringBuilder
        {
            Host = database["Host"],
            Port = database.GetValue("Port", 5432),
            Database = database["Name"],
            Username = database["User"],
            GssEncryptionMode = GssEncryptionMode.Disable,
            Password = string.IsNullOrEmpty(passwordFile) ? null : File.ReadAllText(passwordFile).Trim(),
        }.ConnectionString;
    }

    private static bool IsUnavailable(Exception exception) =>
        exception is PostgresException { IsTransient: true }
        || (exception is NpgsqlException and not PostgresException)
        || exception is SocketException
        || (exception.InnerException is { } inner && IsUnavailable(inner));
}
