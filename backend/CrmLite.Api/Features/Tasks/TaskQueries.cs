using CrmLite.Api.Domain;

namespace CrmLite.Api.Features.Tasks;

public static class TaskQueries
{
    public static IQueryable<TaskItem> InView(this IQueryable<TaskItem> tasks, TaskView? view, DateOnly today) => view switch
    {
        TaskView.Open => tasks.Where(t => !t.IsDone),
        TaskView.Today => tasks.Where(t => !t.IsDone && t.DueDate == today),
        TaskView.Overdue => tasks.Where(t => !t.IsDone && t.DueDate < today),
        TaskView.Upcoming => tasks.Where(t => !t.IsDone && t.DueDate > today),
        TaskView.Done => tasks.Where(t => t.IsDone),
        _ => tasks,
    };

    /// <summary>Abertas por prazo (sem prazo ao fim) e prioridade; depois as concluídas, da mais recente à mais antiga.</summary>
    public static IOrderedQueryable<TaskItem> InListOrder(this IQueryable<TaskItem> tasks) => tasks
        .OrderBy(t => t.IsDone)
        .ThenByDescending(t => t.CompletedAt)
        .ThenBy(t => t.DueDate == null)
        .ThenBy(t => t.DueDate)
        .ThenBy(t => t.Priority == TaskPriority.High ? 0 : t.Priority == TaskPriority.Normal ? 1 : 2)
        .ThenBy(t => t.Id);
}
