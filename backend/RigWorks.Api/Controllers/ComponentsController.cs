using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RigWorks.Application.Builds;
using RigWorks.Application.Catalog;
using RigWorks.Domain.Enums;

namespace RigWorks.Api.Controllers;

[ApiController]
[Route("api/components")]
[Authorize(Policy = "ManageCatalog")]
public sealed class ComponentsController(IComponentCatalog catalog) : ControllerBase
{
    [HttpGet("categories")]
    [AllowAnonymous]
    public ActionResult<ComponentCategory[]> Categories() => Enum.GetValues<ComponentCategory>();

    [HttpGet("brands")]
    [AllowAnonymous]
    public Task<List<BrandSummary>> Brands([FromQuery] ComponentCategory? category, CancellationToken ct) =>
        catalog.GetBrandsAsync(category, ct);

    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType<CatalogPage>(200)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    public async Task<CatalogPage> List([FromQuery] CatalogQuery query, CancellationToken ct)
    {
        var result = CatalogBrowser.Browse(await catalog.LoadAsync(query.Category, [], ct), [], query.ToBrowseQuery());
        return new(result.Items.Select(item => item.Component).ToArray(), result.Page, result.PageSize, result.TotalCount);
    }

    /// <summary>
    /// Search, category filters with counts, sorting and paging in one request. With a
    /// configuration in <c>build</c>, each product also reports how it would fit, and
    /// products with a confirmed conflict are left out unless <c>fit</c> asks for all.
    /// </summary>
    [HttpPost("browse")]
    [AllowAnonymous]
    [ProducesResponseType<BrowseResult>(200)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    public async Task<BrowseResult> Browse(BrowseQuery query, CancellationToken ct)
    {
        var selections = query.Build ?? [];
        var wanted = selections.Select(s => s.ComponentId).Concat(query.Ids ?? []).ToArray();
        var items = await catalog.LoadAsync(query.Category, wanted, ct);
        return CatalogBrowser.Browse(items, SelectedPart.Resolve(selections, items), query);
    }

    [HttpGet("{id:int:min(1)}")]
    [AllowAnonymous]
    [ProducesResponseType<CatalogItem>(200)]
    [ProducesResponseType<ProblemDetails>(404, "application/problem+json")]
    public async Task<ActionResult<CatalogItem>> Get(int id, CancellationToken ct) =>
        await catalog.FindAsync(id, ct) is { } item ? Ok(item) : NotFound();

    [HttpPost]
    [ProducesResponseType<CatalogItem>(201)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(401, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(403, "application/problem+json")]
    public async Task<ActionResult<CatalogItem>> Create(ComponentInput input, CancellationToken ct)
    {
        if (!await catalog.BrandExistsAsync(input.BrandId, ct)) return UnknownBrand();
        var item = await catalog.CreateAsync(input, ct);
        return CreatedAtAction(nameof(Get), new { id = item.Id }, item);
    }

    [HttpPut("{id:int:min(1)}")]
    [ProducesResponseType<ProblemDetails>(409, "application/problem+json")]
    [ProducesResponseType<CatalogItem>(200)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(401, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(403, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(404, "application/problem+json")]
    public async Task<ActionResult<CatalogItem>> Replace(int id, ComponentInput input, CancellationToken ct)
    {
        if (!await catalog.BrandExistsAsync(input.BrandId, ct)) return UnknownBrand();
        return await catalog.ReplaceAsync(id, input, ct) is { } item ? Ok(item) : NotFound();
    }

    [HttpDelete("{id:int:min(1)}")]
    [ProducesResponseType<ProblemDetails>(409, "application/problem+json")]
    [ProducesResponseType(204)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(401, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(403, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(404, "application/problem+json")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct) =>
        await catalog.DeleteAsync(id, ct) ? NoContent() : NotFound();

    private ActionResult UnknownBrand()
    {
        ModelState.AddModelError("brandId", "Choose an existing brand.");
        return ValidationProblem(ModelState);
    }
}
