using System.Security.Claims;
using CrmLite.Api.Common;
using CrmLite.Api.Common.Security;
using CrmLite.Api.Data;
using CrmLite.Api.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Features.Tasks;

public static class TaskEndpoints
{
    public static void MapTasks(this IEndpointRouteBuilder api)
    {
        var group = api.MapGroup("/tasks").WithTags("Tarefas");
        group.MapGet("", List);
        group.MapGet("/{id:guid}", Get);
        group.MapPost("", Create);
        group.MapPut("/{id:guid}", Update);
        group.MapDelete("/{id:guid}", Delete);
        group.MapPost("/{id:guid}/toggle", Toggle);
    }

    private static async Task<PagedResultWithCounts<TaskResponse, TaskCounts>> List(
        [AsParameters] TaskFilter filter, int? page, int? pageSize, CrmDbContext db, AppClock clock, CancellationToken ct)
    {
        var today = clock.Today;
        var tasks = ApplyFilter(db.Tasks, filter);

        var counts = await tasks
            .Where(t => !t.IsDone)
            .GroupBy(_ => 1)
            .Select(g => new TaskCounts(
                g.Count(),
                g.Count(t => t.DueDate == today),
                g.Count(t => t.DueDate < today),
                g.Count(t => t.DueDate > today)))
            .SingleOrDefaultAsync(ct) ?? new TaskCounts(0, 0, 0, 0);

        var result = await tasks
            .InView(filter.View?.Value, today)
            .InListOrder()
            .Select(TaskResponse.Projection)
            .ToPagedAsync(page, pageSize, ct);
        return result.WithCounts(counts);
    }

    private static async Task<TaskResponse> Get(Guid id, CrmDbContext db, CancellationToken ct) =>
        await db.Tasks.Where(t => t.Id == id).Select(TaskResponse.Projection).FirstOrDefaultAsync(ct) ?? throw NotFound();

    private static async Task<Created<TaskResponse>> Create(
        TaskInput input, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var task = new TaskItem { Title = "" };
        await ApplyAsync(task, input, previousOwnerId: null, db, user, ct);

        db.Add(task);
        await db.SaveChangesAsync(ct);
        return TypedResults.Created($"/api/tasks/{task.Id}", await Get(task.Id, db, ct));
    }

    private static async Task<TaskResponse> Update(
        Guid id, TaskInput input, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var task = await FindAsync(db, id, ct);
        await ApplyAsync(task, input, task.OwnerId, db, user, ct);

        await db.SaveChangesAsync(ct);
        return await Get(id, db, ct);
    }

    private static async Task<TaskResponse> Toggle(
        Guid id, ToggleTaskInput input, CrmDbContext db, AppClock clock, CancellationToken ct)
    {
        var task = await FindAsync(db, id, ct);
        var validator = new Validator();
        var isDone = validator.Required("isDone", input.IsDone);
        validator.ThrowIfInvalid();

        if (task.IsDone != isDone)
        {
            task.IsDone = isDone;
            task.CompletedAt = isDone ? clock.Now : null;
            await db.SaveChangesAsync(ct);
        }

        return await Get(id, db, ct);
    }

    private static async Task<NoContent> Delete(Guid id, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var task = await FindAsync(db, id, ct);
        user.EnsureCanDelete(task.OwnerId);

        db.Remove(task);
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    private static async Task ApplyAsync(
        TaskItem task, TaskInput input, Guid? previousOwnerId, CrmDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var validator = new Validator();
        task.Title = validator.Required("title", input.Title, FieldLimits.Name);
        task.Description = validator.Optional("description", input.Description, FieldLimits.Notes);
        task.DueDate = input.DueDate;
        task.RemindAt = input.RemindAt;
        task.Priority = input.Priority ?? TaskPriority.Normal;
        task.OwnerId = await db.ResolveOwnerAsync(validator, input.OwnerId, user.GetId(), previousOwnerId, ct);

        var links = await db.ResolveLinksAsync(validator, input.CustomerId, input.LeadId, input.OpportunityId, ct);
        task.CustomerId = links.CustomerId;
        task.LeadId = links.LeadId;
        task.OpportunityId = links.OpportunityId;
        validator.ThrowIfInvalid();
    }

    /// <summary>Aplica todos os filtros, menos o de visão, que não afeta as contagens.</summary>
    private static IQueryable<TaskItem> ApplyFilter(IQueryable<TaskItem> tasks, TaskFilter filter)
    {
        if (filter.OwnerId is { } ownerId)
        {
            tasks = tasks.Where(t => t.OwnerId == ownerId);
        }

        if (filter.CustomerId is { } customerId)
        {
            tasks = tasks.Where(t => t.CustomerId == customerId);
        }

        if (filter.LeadId is { } leadId)
        {
            tasks = tasks.Where(t => t.LeadId == leadId);
        }

        if (filter.OpportunityId is { } opportunityId)
        {
            tasks = tasks.Where(t => t.OpportunityId == opportunityId);
        }

        if (SearchPattern.Contains(filter.Search) is { } pattern)
        {
            tasks = tasks.Where(t =>
                CrmDbContext.Matches(t.Title, pattern)
                || CrmDbContext.Matches(t.Description, pattern)
                || CrmDbContext.Matches(t.Customer!.Name, pattern)
                || CrmDbContext.Matches(t.Lead!.Name, pattern));
        }

        return tasks;
    }

    private static async Task<TaskItem> FindAsync(CrmDbContext db, Guid id, CancellationToken ct) =>
        await db.Tasks.FirstOrDefaultAsync(t => t.Id == id, ct) ?? throw NotFound();

    private static ApiException NotFound() => ApiException.NotFound("Tarefa não encontrada.");
}
