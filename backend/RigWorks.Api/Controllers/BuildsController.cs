using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RigWorks.Application.Builds;

namespace RigWorks.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/builds")]
public sealed class BuildsController(IBuildStore store) : ControllerBase
{
    private string Owner => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    [AllowAnonymous]
    [HttpPost("evaluate")]
    [ProducesResponseType<Evaluation>(200)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    public async Task<ActionResult<Evaluation>> Evaluate(ConfigurationInput input, CancellationToken ct)
    {
        var parts = await Resolve(input, ct);
        if (!ModelState.IsValid) return ValidationProblem(ModelState);
        return Ok(BuildEvaluator.Evaluate(parts, input.Budget));
    }

    [HttpGet]
    [ProducesResponseType<ProblemDetails>(401, "application/problem+json")]
    [ProducesResponseType<List<BuildSummary>>(200)]
    public Task<List<BuildSummary>> List(CancellationToken ct) => store.ListAsync(Owner, ct);

    [HttpGet("{id:int:min(1)}")]
    [ProducesResponseType<SavedBuild>(200)]
    [ProducesResponseType<ProblemDetails>(401, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(404, "application/problem+json")]
    public async Task<ActionResult<SavedBuild>> Get(int id, CancellationToken ct) =>
        await store.GetAsync(Owner, id, ct) is { } build ? Ok(build) : NotFound();

    [HttpPost]
    [ProducesResponseType<SavedBuild>(201)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(401, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(409, "application/problem+json")]
    public Task<ActionResult<SavedBuild>> Create(BuildInput input, CancellationToken ct) => Save(null, input, ct);

    [HttpPut("{id:int:min(1)}")]
    [ProducesResponseType<SavedBuild>(200)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(401, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(404, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(409, "application/problem+json")]
    public Task<ActionResult<SavedBuild>> Replace(int id, BuildInput input, CancellationToken ct) => Save(id, input, ct);

    [HttpDelete("{id:int:min(1)}")]
    [ProducesResponseType(204)]
    [ProducesResponseType<ValidationProblemDetails>(400, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(401, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(404, "application/problem+json")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct) =>
        await store.DeleteAsync(Owner, id, ct) ? NoContent() : NotFound();

    private async Task<ActionResult<SavedBuild>> Save(int? id, BuildInput input, CancellationToken ct)
    {
        var parts = await Resolve(input, ct);
        if (!ModelState.IsValid) return ValidationProblem(ModelState);
        var savedId = await store.SaveAsync(Owner, id, input, parts, ct);
        if (savedId == null) return NotFound();
        var result = new SavedBuild(savedId.Value, input.Name.Trim(), BuildEvaluator.Evaluate(parts, input.Budget));
        return id == null ? CreatedAtAction(nameof(Get), new { id = result.Id }, result) : Ok(result);
    }

    private async Task<SelectedPart[]> Resolve(ConfigurationInput input, CancellationToken ct)
    {
        var items = await store.ResolveAsync(input.Selections.Select(s => s.ComponentId).ToArray(), ct);
        var byId = items.ToDictionary(i => i.Id);
        var selected = new List<SelectedPart>();
        foreach (var row in input.Selections)
        {
            if (!byId.TryGetValue(row.ComponentId, out var item) || item.Category != row.Category)
            {
                ModelState.AddModelError("selections", $"Product {row.ComponentId} is unavailable in {row.Category}.");
                continue;
            }
            var part = new SelectedPart(item, row.Quantity);
            if (!part.AllowsMultiple && (row.Quantity != 1 ||
                selected.Any(p => !p.AllowsMultiple && p.Component.Category == row.Category)))
                ModelState.AddModelError("selections", $"Only one {row.Category} product is allowed in this slot.");
            selected.Add(part);
        }
        return selected.ToArray();
    }
}
