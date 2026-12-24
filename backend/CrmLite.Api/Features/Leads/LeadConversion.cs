using System.Security.Claims;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using CrmLite.Api.Features.Opportunities;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Leads;

public static class LeadConversion
{
    /// <summary>Transforma o lead em cliente, leva o histórico junto e pode abrir uma oportunidade.</summary>
    public static async Task<ConvertLeadResponse> Convert(
        Guid id, ConvertLeadInput input, CrmDbContext db, AppClock clock, ClaimsPrincipal user, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        // A mesma trava do Kanban evita conversão dupla e posição repetida na coluna.
        await db.LockAsync(AdvisoryLock.Pipeline, ct);

        var lead = await db.Leads.FirstOrDefaultAsync(l => l.Id == id, ct) ?? throw LeadEndpoints.NotFound();
        if (lead.Status == LeadStatus.Converted)
        {
            throw ApiException.Conflict("Este lead já foi convertido em cliente.");
        }

        var customer = CreateCustomer(lead);
        db.Add(customer);

        var opportunity = input.CreateOpportunity ? await CreateOpportunityAsync(input, lead, customer, db, clock, ct) : null;
        if (opportunity is not null)
        {
            db.Add(opportunity);
        }

        db.Add(new Interaction
        {
            Type = InteractionType.System,
            Content = "Lead convertido em cliente.",
            OccurredAt = clock.Now,
            CreatedAt = clock.Now,
            CustomerId = customer.Id,
            LeadId = lead.Id,
            UserId = user.GetId(),
        });

        lead.Status = LeadStatus.Converted;
        lead.CustomerId = customer.Id;
        await db.SaveChangesAsync(ct);

        await db.Interactions
            .Where(i => i.LeadId == id && i.CustomerId == null)
            .ExecuteUpdateAsync(set => set.SetProperty(i => i.CustomerId, customer.Id), ct);
        await db.Tasks
            .Where(t => t.LeadId == id && t.CustomerId == null)
            .ExecuteUpdateAsync(set => set.SetProperty(t => t.CustomerId, customer.Id), ct);

        await transaction.CommitAsync(ct);
        return new ConvertLeadResponse(customer.Id, opportunity?.Id);
    }

    private static Customer CreateCustomer(Lead lead)
    {
        var customer = new Customer
        {
            Type = lead.Company is null ? CustomerType.Person : CustomerType.Company,
            Name = lead.Company ?? lead.Name,
            Email = lead.Email,
            Phone = lead.Phone,
            Notes = lead.Notes,
            OwnerId = lead.OwnerId,
        };

        if (lead.Company is not null)
        {
            customer.Contacts.Add(new Contact
            {
                Name = lead.Name,
                Email = lead.Email,
                Phone = lead.Phone,
                IsPrimary = true,
            });
        }

        return customer;
    }

    private static async Task<Opportunity> CreateOpportunityAsync(
        ConvertLeadInput input, Lead lead, Customer customer, CrmDbContext db, AppClock clock, CancellationToken ct)
    {
        var validator = new Validator();
        var title = validator.Required("title", input.Title, FieldLimits.Name);
        var value = validator.Money("value", input.Value) ?? lead.EstimatedValue ?? 0;
        validator.ThrowIfInvalid();

        var stage = await db.Stages.Where(s => s.Kind == StageKind.Open).OrderBy(s => s.Position).FirstAsync(ct);
        var opportunity = new Opportunity
        {
            Title = title,
            Customer = customer,
            Contact = customer.Contacts.FirstOrDefault(),
            Value = value,
            ExpectedCloseDate = input.ExpectedCloseDate,
            Source = lead.Source,
            OwnerId = lead.OwnerId,
            Position = await db.NextPositionAsync(stage.Id, ct),
        };
        opportunity.EnterStage(stage, lostReason: null, clock.Now);
        return opportunity;
    }
}
