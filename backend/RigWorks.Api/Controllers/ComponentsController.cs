using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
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
    public Task<List<BrandSummary>> Brands(CancellationToken ct) => catalog.GetBrandsAsync(ct);

    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType<CatalogPage>(200)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    public Task<CatalogPage> List([FromQuery] CatalogQuery query, CancellationToken ct) =>
        catalog.SearchAsync(query, ct);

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
