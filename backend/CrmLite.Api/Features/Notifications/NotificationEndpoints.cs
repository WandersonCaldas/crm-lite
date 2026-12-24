using System.Globalization;
using System.Security.Claims;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Notifications;

public enum NotificationKind { TaskOverdue, TaskReminder, TaskToday, Appointment }

/// <param name="Key">Identifica o aviso; muda quando o prazo ou o horário muda.</param>
/// <param name="When">Data pura (yyyy-MM-dd) para prazos; instante UTC para lembretes e compromissos.</param>
public record NotificationItem(string Key, NotificationKind Kind, string Title, string When, Guid EntityId);

public record NotificationsResponse(int Count, List<NotificationItem> Items);

public static class NotificationEndpoints
{
    private const int MaxItems = 30;
    private static readonly TimeSpan AppointmentWindow = TimeSpan.FromHours(24);

    public static void MapNotifications(this IEndpointRouteBuilder api) =>
        api.MapGet("/notifications", List).WithTags("Notificações");

    private static async Task<NotificationsResponse> List(
        CrmDbContext db, AppClock clock, ClaimsPrincipal user, CancellationToken ct)
    {
        var userId = user.GetId();
        var today = clock.Today;
        var now = clock.Now;
        var appointmentsUntil = now + AppointmentWindow;

        var tasks = db.Tasks.Where(t => t.OwnerId == userId && !t.IsDone && (t.DueDate <= today || t.RemindAt <= now));
        var appointments = db.Appointments.Where(a => a.OwnerId == userId && a.StartsAt >= now && a.StartsAt <= appointmentsUntil);
        var count = await tasks.CountAsync(ct) + await appointments.CountAsync(ct);

        var dueTasks = await tasks
            .OrderBy(t => t.DueDate < today ? 0 : t.RemindAt <= now ? 1 : 2)
            .ThenBy(t => t.DueDate)
            .Take(MaxItems)
            .Select(t => new { t.Id, t.Title, t.DueDate, t.RemindAt })
            .ToListAsync(ct);
        var nextAppointments = await appointments
            .OrderBy(a => a.StartsAt)
            .Take(MaxItems)
            .Select(a => new { a.Id, a.Title, a.StartsAt })
            .ToListAsync(ct);

        // Cada tarefa entra uma vez só, pelo motivo mais urgente.
        var items = dueTasks
            .Select(t =>
                t.DueDate < today ? Create(NotificationKind.TaskOverdue, t.Id, t.Title, Format(t.DueDate.Value))
                : t.RemindAt <= now ? Create(NotificationKind.TaskReminder, t.Id, t.Title, Format(t.RemindAt.Value))
                : Create(NotificationKind.TaskToday, t.Id, t.Title, Format(today)))
            .Concat(nextAppointments.Select(a =>
                Create(NotificationKind.Appointment, a.Id, a.Title, Format(a.StartsAt))))
            .Take(MaxItems)
            .ToList();

        return new NotificationsResponse(count, items);
    }

    private static NotificationItem Create(NotificationKind kind, Guid id, string title, string when) =>
        new($"{kind}:{id}:{when}", kind, title, when, id);

    private static string Format(DateOnly date) => date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    private static string Format(DateTimeOffset instant) =>
        instant.UtcDateTime.ToString("yyyy-MM-ddTHH:mm:ssZ", CultureInfo.InvariantCulture);
}
