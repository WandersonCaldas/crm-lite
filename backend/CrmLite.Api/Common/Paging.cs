using Microsoft.EntityFrameworkCore;

namespace CrmLite.Api.Common;

public record PagedResult<T>(IReadOnlyList<T> Items, int Total, int Page, int PageSize);

public record PagedResultWithCounts<T, TCounts>(
    IReadOnlyList<T> Items, int Total, int Page, int PageSize, TCounts Counts)
    : PagedResult<T>(Items, Total, Page, PageSize);

public static class PagingExtensions
{
    private const int DefaultPageSize = 20;
    private const int MaxPageSize = 100;
    private const int MaxPage = 1_000_000;

    public static async Task<PagedResult<T>> ToPagedAsync<T>(
        this IQueryable<T> query, int? page, int? pageSize, CancellationToken ct)
    {
        var number = Math.Clamp(page ?? 1, 1, MaxPage);
        var size = Math.Clamp(pageSize ?? DefaultPageSize, 1, MaxPageSize);

        var total = await query.CountAsync(ct);
        var items = await query.Skip((number - 1) * size).Take(size).ToListAsync(ct);
        return new PagedResult<T>(items, total, number, size);
    }

    public static PagedResultWithCounts<T, TCounts> WithCounts<T, TCounts>(this PagedResult<T> result, TCounts counts) =>
        new(result.Items, result.Total, result.Page, result.PageSize, counts);
}
