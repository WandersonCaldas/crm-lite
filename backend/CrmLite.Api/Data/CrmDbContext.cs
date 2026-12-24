using CrmLite.Api.Common;
using CrmLite.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Data;

public class CrmDbContext(DbContextOptions<CrmDbContext> options, TimeProvider timeProvider) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<CompanyProfile> Company => Set<CompanyProfile>();
    public DbSet<CompanyLogo> CompanyLogo => Set<CompanyLogo>();
    public DbSet<Stage> Stages => Set<Stage>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Contact> Contacts => Set<Contact>();
    public DbSet<Lead> Leads => Set<Lead>();
    public DbSet<Opportunity> Opportunities => Set<Opportunity>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<TaskItem> Tasks => Set<TaskItem>();
    public DbSet<Interaction> Interactions => Set<Interaction>();

    /// <summary>Texto contém o padrão, sem diferenciar acentos nem maiúsculas. Só existe no banco.</summary>
    public static bool Matches(string? text, string pattern) =>
        throw new InvalidOperationException("Use apenas em consultas do Entity Framework.");

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken ct = default)
    {
        SetAuditDates();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, ct);
    }

    /// <summary>
    /// Serializa operações concorrentes de um mesmo tipo até o fim da transação atual.
    /// </summary>
    public Task LockAsync(AdvisoryLock key, CancellationToken ct) =>
        Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock({(long)key})", ct);

    protected override void ConfigureConventions(ModelConfigurationBuilder configuration)
    {
        configuration.Properties<decimal>().HavePrecision(14, 2);
        configuration.Properties<Enum>().HaveConversion<string>().HaveMaxLength(20);
    }

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.HasPostgresExtension("unaccent");
        model.HasDbFunction(() => Matches(default, default!)).HasName("search_matches");

        model.Entity<User>(user =>
        {
            user.Property(u => u.Name).HasMaxLength(FieldLimits.Name);
            user.Property(u => u.Email).HasMaxLength(FieldLimits.Email);
            user.Property(u => u.Phone).HasMaxLength(FieldLimits.Phone);
            user.Property(u => u.SecurityStamp).HasMaxLength(32);
            user.HasIndex(u => u.Email).IsUnique();
        });

        model.Entity<CompanyProfile>(company =>
        {
            company.ToTable("Company", table =>
                table.HasCheckConstraint("CK_Company_Singleton", $"\"Id\" = {CompanyProfile.SingletonId}"));
            company.Property(c => c.Id).ValueGeneratedNever();
            company.Property(c => c.Name).HasMaxLength(FieldLimits.Name);
            company.Property(c => c.Document).HasMaxLength(FieldLimits.Document);
            company.Property(c => c.Email).HasMaxLength(FieldLimits.Email);
            company.Property(c => c.Phone).HasMaxLength(FieldLimits.Phone);
            company.Property(c => c.Address).HasMaxLength(FieldLimits.Address);
            company.Property(c => c.City).HasMaxLength(FieldLimits.ShortText);
            company.Property(c => c.State).HasMaxLength(FieldLimits.State);
        });

        model.Entity<CompanyLogo>(logo =>
        {
            logo.ToTable("CompanyLogo", table =>
                table.HasCheckConstraint("CK_CompanyLogo_Singleton", $"\"Id\" = {CompanyProfile.SingletonId}"));
            logo.Property(l => l.Id).ValueGeneratedNever();
            logo.Property(l => l.ContentType).HasMaxLength(20);
            logo.Property(l => l.Version).HasMaxLength(16);
        });

        model.Entity<Stage>(stage =>
        {
            stage.Property(s => s.Name).HasMaxLength(FieldLimits.StageName);
            stage.Property(s => s.Color).HasMaxLength(20);
        });

        model.Entity<Customer>(customer =>
        {
            customer.Property(c => c.Name).HasMaxLength(FieldLimits.Name);
            customer.Property(c => c.TradeName).HasMaxLength(FieldLimits.Name);
            customer.Property(c => c.Document).HasMaxLength(FieldLimits.Document);
            customer.Property(c => c.Email).HasMaxLength(FieldLimits.Email);
            customer.Property(c => c.Phone).HasMaxLength(FieldLimits.Phone);
            customer.Property(c => c.Address).HasMaxLength(FieldLimits.Address);
            customer.Property(c => c.City).HasMaxLength(FieldLimits.ShortText);
            customer.Property(c => c.State).HasMaxLength(FieldLimits.State);
            customer.Property(c => c.Segment).HasMaxLength(FieldLimits.ShortText);
            customer.Property(c => c.Notes).HasMaxLength(FieldLimits.Notes);
            customer.HasOne(c => c.Owner).WithMany().OnDelete(DeleteBehavior.Restrict);
            customer.HasIndex(c => c.Document).IsUnique();
            customer.HasIndex(c => c.Name);
        });

        model.Entity<Contact>(contact =>
        {
            contact.Property(c => c.Name).HasMaxLength(FieldLimits.Name);
            contact.Property(c => c.Position).HasMaxLength(FieldLimits.ShortText);
            contact.Property(c => c.Email).HasMaxLength(FieldLimits.Email);
            contact.Property(c => c.Phone).HasMaxLength(FieldLimits.Phone);
            contact.HasOne(c => c.Customer).WithMany(c => c.Contacts).OnDelete(DeleteBehavior.Cascade);
            contact.HasIndex(c => c.CustomerId, "IX_Contacts_CustomerId");
            contact.HasIndex(c => c.CustomerId, "IX_Contacts_Primary").IsUnique().HasFilter("\"IsPrimary\"");
        });

        model.Entity<Lead>(lead =>
        {
            lead.Property(l => l.Name).HasMaxLength(FieldLimits.Name);
            lead.Property(l => l.Company).HasMaxLength(FieldLimits.Name);
            lead.Property(l => l.Email).HasMaxLength(FieldLimits.Email);
            lead.Property(l => l.Phone).HasMaxLength(FieldLimits.Phone);
            lead.Property(l => l.Notes).HasMaxLength(FieldLimits.Notes);
            lead.HasOne(l => l.Owner).WithMany().OnDelete(DeleteBehavior.Restrict);
            lead.HasOne(l => l.Customer).WithMany().OnDelete(DeleteBehavior.SetNull);
            lead.HasIndex(l => l.CreatedAt);
        });

        model.Entity<Opportunity>(opportunity =>
        {
            opportunity.Property(o => o.Title).HasMaxLength(FieldLimits.Name);
            opportunity.Property(o => o.Notes).HasMaxLength(FieldLimits.Notes);
            opportunity.Property(o => o.LostReason).HasMaxLength(FieldLimits.LostReason);
            opportunity.HasOne(o => o.Customer).WithMany(c => c.Opportunities).OnDelete(DeleteBehavior.Restrict);
            opportunity.HasOne(o => o.Contact).WithMany().OnDelete(DeleteBehavior.SetNull);
            opportunity.HasOne(o => o.Stage).WithMany().OnDelete(DeleteBehavior.Restrict);
            opportunity.HasOne(o => o.Owner).WithMany().OnDelete(DeleteBehavior.Restrict);
            opportunity.HasIndex(o => new { o.StageId, o.Position });
            opportunity.HasIndex(o => o.ClosedAt);
            opportunity.HasIndex(o => o.CreatedAt);
        });

        model.Entity<Appointment>(appointment =>
        {
            appointment.Property(a => a.Title).HasMaxLength(FieldLimits.Name);
            appointment.Property(a => a.Description).HasMaxLength(FieldLimits.Notes);
            appointment.Property(a => a.Location).HasMaxLength(FieldLimits.Address);
            appointment.HasOne(a => a.Customer).WithMany().OnDelete(DeleteBehavior.SetNull);
            appointment.HasOne(a => a.Opportunity).WithMany().OnDelete(DeleteBehavior.SetNull);
            appointment.HasOne(a => a.Owner).WithMany().OnDelete(DeleteBehavior.Restrict);
            appointment.HasIndex(a => new { a.StartsAt, a.EndsAt });
        });

        model.Entity<TaskItem>(task =>
        {
            task.Property(t => t.Title).HasMaxLength(FieldLimits.Name);
            task.Property(t => t.Description).HasMaxLength(FieldLimits.Notes);
            task.HasOne(t => t.Customer).WithMany().OnDelete(DeleteBehavior.SetNull);
            task.HasOne(t => t.Lead).WithMany().OnDelete(DeleteBehavior.SetNull);
            task.HasOne(t => t.Opportunity).WithMany().OnDelete(DeleteBehavior.SetNull);
            task.HasOne(t => t.Owner).WithMany().OnDelete(DeleteBehavior.Restrict);
            task.HasIndex(t => new { t.OwnerId, t.IsDone, t.DueDate });
        });

        model.Entity<Interaction>(interaction =>
        {
            interaction.Property(i => i.Content).HasMaxLength(FieldLimits.Notes);
            interaction.HasOne(i => i.Customer).WithMany(c => c.Interactions).OnDelete(DeleteBehavior.Cascade);
            interaction.HasOne(i => i.Lead).WithMany().OnDelete(DeleteBehavior.SetNull);
            interaction.HasOne(i => i.Opportunity).WithMany(o => o.Interactions).OnDelete(DeleteBehavior.SetNull);
            interaction.HasOne(i => i.User).WithMany().OnDelete(DeleteBehavior.Restrict);
            interaction.HasIndex(i => i.OccurredAt);
            interaction.HasIndex(i => new { i.CustomerId, i.OccurredAt });
            interaction.HasIndex(i => new { i.LeadId, i.OccurredAt });
            interaction.HasIndex(i => new { i.OpportunityId, i.OccurredAt });
        });
    }

    private void SetAuditDates()
    {
        var now = timeProvider.GetUtcNow();

        foreach (var entry in ChangeTracker.Entries<AuditedEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                // Os dados de demonstração chegam com datas próprias.
                if (entry.Entity.CreatedAt == default)
                {
                    entry.Entity.CreatedAt = now;
                }

                if (entry.Entity.UpdatedAt == default)
                {
                    entry.Entity.UpdatedAt = entry.Entity.CreatedAt;
                }
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = now;
            }
        }
    }
}

public enum AdvisoryLock : long
{
    Setup = 7_301,
    Users = 7_302,
    Pipeline = 7_303,
    Logo = 7_304,
}
