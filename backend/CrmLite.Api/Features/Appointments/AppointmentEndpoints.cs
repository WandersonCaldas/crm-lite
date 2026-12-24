using System.Security.Claims;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Appointments;

public static class AppointmentEndpoints
{
    private const int MaxRangeDays = 100;
    private const int MaxYear = 2100;

    public static void MapAppointments(this IEndpointRouteBuilder api)
    {
        var group = api.MapGroup("/appointments").WithTags("Agenda");
        group.MapGet("", List);
        group.MapGet("/{id:guid}", Get);
        group.MapPost("", Create);
        group.MapPut("/{id:guid}", Update);
        group.MapDelete("/{id:guid}", Delete);
    }

    /// <summary>Sem período informado, lista a partir de hoje até o limite do intervalo.</summary>
    private static Task<List<AppointmentResponse>> List(
        [AsParameters] AppointmentFilter filter, CrmDbContext db, AppClock clock, CancellationToken ct)
    {
        var from = (filter.From ?? clock.StartOf(clock.Today)).ToUniversalTime();
        if (from.Year > MaxYear)
        {
            throw ApiException.BadRequest($"Informe um período até o ano {MaxYear}.");
        }

        var to = filter.To?.ToUniversalTime() ?? clock.StartOf(clock.ToLocalDate(from).AddDays(MaxRangeDays));

        if (to <= from || (to - from).TotalDays > MaxRangeDays + 1)
        {
            throw ApiException.BadRequest($"Informe um período válido de até {MaxRangeDays} dias.");
        }

        var appointments = db.Appointments.Where(a => a.StartsAt < to && a.EndsAt > from);

        if (filter.OwnerId is { } ownerId)
        {
            appointments = appointments.Where(a => a.OwnerId == ownerId);
        }

        if (filter.CustomerId is { } customerId)
        {
            appointments = appointments.Where(a => a.CustomerId == customerId);
        }

        if (filter.OpportunityId is { } opportunityId)
        {
            appointments = appointments.Where(a => a.OpportunityId == opportunityId);
        }

        return appointments
            .OrderBy(a => a.StartsAt)
            .ThenBy(a => a.EndsAt)
            .Select(AppointmentResponse.Projection)
            .ToListAsync(ct);
    }

    private static async Task<AppointmentResponse> Get(Guid id, CrmDbContext db, CancellationToken ct) =>
        await db.Appointments.Where(a => a.Id == id).Select(AppointmentResponse.Projection).FirstOrDefaultAsync(ct)
            ?? throw NotFound();

    private static async Task<Created<AppointmentResponse>> Create(
        AppointmentInput input, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var appointment = new Appointment { Title = "" };
        await ApplyAsync(appointment, input, previousOwnerId: null, db, user, ct);

        db.Add(appointment);
        await db.SaveChangesAsync(ct);
        return TypedResults.Created($"/api/appointments/{appointment.Id}", await Get(appointment.Id, db, ct));
    }

    private static async Task<AppointmentResponse> Update(
        Guid id, AppointmentInput input, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var appointment = await db.Appointments.FirstOrDefaultAsync(a => a.Id == id, ct) ?? throw NotFound();
        await ApplyAsync(appointment, input, appointment.OwnerId, db, user, ct);

        await db.SaveChangesAsync(ct);
        return await Get(id, db, ct);
    }

    private static async Task<NoContent> Delete(Guid id, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var appointment = await db.Appointments.FirstOrDefaultAsync(a => a.Id == id, ct) ?? throw NotFound();
        user.EnsureCanDelete(appointment.OwnerId);

        db.Remove(appointment);
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    private static async Task ApplyAsync(
        Appointment appointment, AppointmentInput input, Guid? previousOwnerId, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var validator = new Validator();
        appointment.Title = validator.Required("title", input.Title, FieldLimits.Name);
        appointment.Description = validator.Optional("description", input.Description, FieldLimits.Notes);
        appointment.Type = input.Type ?? AppointmentType.Meeting;
        appointment.StartsAt = validator.Required("startsAt", input.StartsAt);
        appointment.EndsAt = validator.Required("endsAt", input.EndsAt);
        validator.Check(
            input.StartsAt is null || input.EndsAt is null || input.EndsAt > input.StartsAt,
            "endsAt", "O término deve ser depois do início.");
        appointment.Location = validator.Optional("location", input.Location, FieldLimits.Address);
        appointment.OwnerId = await db.ResolveOwnerAsync(validator, input.OwnerId, user, previousOwnerId, ct);

        var links = await db.ResolveLinksAsync(validator, input.CustomerId, leadId: null, input.OpportunityId, ct);
        appointment.CustomerId = links.CustomerId;
        appointment.OpportunityId = links.OpportunityId;
        validator.ThrowIfInvalid();
    }

    private static ApiException NotFound() => ApiException.NotFound("Compromisso não encontrado.");
}
