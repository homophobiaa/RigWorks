using Microsoft.EntityFrameworkCore;
using RigWorks.Application.Builds;
using RigWorks.Application.Catalog;
using RigWorks.Domain.Entities;

namespace RigWorks.Infrastructure.Data;

public sealed class BuildStore(RigWorksDbContext db) : IBuildStore
{
    private IQueryable<PcBuild> Owned(string owner) => db.PcBuilds.Where(b => b.UserId == owner);

    public Task<List<CatalogItem>> ResolveAsync(int[] ids, CancellationToken ct) =>
        ComponentCatalog.Project(db.Components.Where(c => ids.Contains(c.Id))).ToListAsync(ct);

    public Task<List<BuildSummary>> ListAsync(string owner, CancellationToken ct) =>
        Owned(owner).OrderByDescending(b => b.Id)
            .Select(b => new BuildSummary(b.Id, b.Name, b.Budget, b.Selections.Sum(s => s.Quantity))).ToListAsync(ct);

    public async Task<SavedBuild?> GetAsync(string owner, int id, CancellationToken ct)
    {
        var build = await Owned(owner).AsNoTracking().Include(b => b.Selections)
            .SingleOrDefaultAsync(b => b.Id == id, ct);
        if (build == null) return null;
        var parts = await ResolveAsync(build.Selections.Select(s => s.ComponentId).ToArray(), ct);
        var quantities = build.Selections.ToDictionary(s => s.ComponentId, s => s.Quantity);
        var selected = parts.Select(c => new SelectedPart(c, quantities[c.Id])).ToArray();
        return new(id, build.Name, BuildEvaluator.Evaluate(selected, build.Budget));
    }

    public async Task<int?> SaveAsync(string owner, int? id, BuildInput input, SelectedPart[] parts, CancellationToken ct)
    {
        PcBuild build;
        if (id == null)
        {
            build = new PcBuild { UserId = owner, Name = input.Name.Trim() };
            db.PcBuilds.Add(build);
        }
        else
        {
            var existing = await Owned(owner).Include(b => b.Selections).SingleOrDefaultAsync(b => b.Id == id, ct);
            if (existing == null) return null;
            build = existing;
            build.Name = input.Name.Trim();
        }

        build.Budget = input.Budget;
        build.Selections.RemoveAll(s => !parts.Any(x => x.Component.Id == s.ComponentId));
        foreach (var selection in parts)
        {
            var slot = build.Selections.SingleOrDefault(s => s.ComponentId == selection.Component.Id);
            if (slot == null)
            {
                slot = new BuildSelection { Category = selection.Component.Category, ComponentId = selection.Component.Id };
                build.Selections.Add(slot);
            }
            slot.Quantity = selection.Quantity;
            slot.IsCaseFan = selection.IsCaseFan;
        }
        await db.SaveChangesAsync(ct);
        return build.Id;
    }

    public async Task<bool> DeleteAsync(string owner, int id, CancellationToken ct) =>
        await Owned(owner).Where(b => b.Id == id).ExecuteDeleteAsync(ct) == 1;
}
