using System.Net.Http.Json;
using System.Text.Json;
using CrmLite.Api.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace CrmLite.Tests;

/// <summary>Sobe a API contra um banco recém-criado, descartado no fim. Cada classe de testes tem o seu.</summary>
public class ApiFixture : IAsyncLifetime
{
    public const string AdminEmail = "ana@empresa.com.br";
    public const string Password = "senha-de-teste-1";

    private readonly string databaseName = $"crmlite_test_{Guid.NewGuid():N}";
    private WebApplicationFactory<Program> factory = null!;

    /// <summary>Cliente autenticado como administrador, quando a instalação já foi configurada.</summary>
    public HttpClient Admin { get; private set; } = null!;

    public IServiceProvider Services => factory.Services;

    protected virtual bool RunSetup => true;
    protected virtual bool LoadDemo => false;
    protected virtual Dictionary<string, string> Settings => new() { ["RateLimiting:AuthPermitsPerMinute"] = "10000" };

    public async Task InitializeAsync()
    {
        await ExecuteOnServerAsync($"CREATE DATABASE {databaseName}");

        var connection = new NpgsqlConnectionStringBuilder(ServerConnectionString) { Database = databaseName };
        factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.UseSetting("ConnectionStrings:Default", connection.ConnectionString);
            foreach (var (key, value) in Settings)
            {
                builder.UseSetting(key, value);
            }
        });

        Admin = CreateClient();
        if (RunSetup)
        {
            await Admin.PostOkAsync("/api/setup", new
            {
                companyName = "Empresa Teste",
                name = "Ana Souza",
                email = AdminEmail,
                password = Password,
                loadDemo = LoadDemo,
            });
        }
    }

    public async Task DisposeAsync()
    {
        await factory.DisposeAsync();
        await ExecuteOnServerAsync($"DROP DATABASE {databaseName} WITH (FORCE)");
    }

    /// <summary>Cliente sem sessão, já com o cabeçalho exigido nas escritas.</summary>
    public HttpClient CreateClient()
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-CRM", "1");
        return client;
    }

    public async Task<HttpClient> LoginAsync(string email, string password = Password)
    {
        var client = CreateClient();
        await client.PostOkAsync("/api/auth/login", new { email, password });
        return client;
    }

    /// <summary>Cria um vendedor e devolve seu id e um cliente autenticado como ele.</summary>
    public async Task<(Guid Id, string Email, HttpClient Client)> CreateSellerAsync()
    {
        var email = $"{Guid.NewGuid():N}@empresa.com.br";
        var user = await Admin.PostOkAsync("/api/users", new { name = "Vendedor", email, role = "Seller", password = Password });
        return (user.Id(), email, await LoginAsync(email));
    }

    /// <summary>Acesso direto ao banco, para montar cenários no passado.</summary>
    public async Task WithDbAsync(Func<CrmDbContext, Task> action)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        await action(scope.ServiceProvider.GetRequiredService<CrmDbContext>());
    }

    private static string ServerConnectionString =>
        Environment.GetEnvironmentVariable("CRMLITE_TEST_DB")
        ?? throw new InvalidOperationException("Defina CRMLITE_TEST_DB com a conexão de um PostgreSQL de testes.");

    private static async Task ExecuteOnServerAsync(string sql)
    {
        await using var source = NpgsqlDataSource.Create(ServerConnectionString);
        await using var command = source.CreateCommand(sql);
        await command.ExecuteNonQueryAsync();
    }
}
