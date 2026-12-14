using Microsoft.EntityFrameworkCore;
using RigWorks.Application.Catalog;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;

namespace RigWorks.Infrastructure.Data;

public sealed class ComponentCatalog(RigWorksDbContext db) : IComponentCatalog
{
    public Task<List<BrandSummary>> GetBrandsAsync(ComponentCategory? category, CancellationToken ct) =>
        db.Brands.AsNoTracking()
            .Where(b => category == null || b.Components.Any(c => c.Category == category))
            .OrderBy(b => b.Name)
            .Select(b => new BrandSummary(b.Id, b.Name)).ToListAsync(ct);

    // One query. Search, filters and fit are decided in memory by CatalogBrowser.
    public Task<List<CatalogItem>> LoadAsync(ComponentCategory? category, IReadOnlyCollection<int> alsoIds, CancellationToken ct) =>
        Project(db.Components.Where(c => category == null || c.Category == category || alsoIds.Contains(c.Id))).ToListAsync(ct);

    public Task<bool> BrandExistsAsync(int id, CancellationToken ct) =>
        db.Brands.AnyAsync(b => b.Id == id, ct);

    internal static IQueryable<CatalogItem> Project(IQueryable<Component> query) =>
        query.AsNoTracking().Select(c => new CatalogItem(c.Id, c.Name,
            new BrandSummary(c.BrandId, c.Brand.Name), c.Category, c.Price, c.Cpu, c.Motherboard, c.Memory,
            c.Gpu, c.Storage, c.PowerSupply, c.Case, c.Cooling, c.Origin, c.Image));

    public Task<CatalogItem?> FindAsync(int id, CancellationToken ct) =>
        Project(db.Components.Where(c => c.Id == id)).SingleOrDefaultAsync(ct);

    public async Task<CatalogItem> CreateAsync(ComponentInput input, CancellationToken ct)
    {
        var component = new Component { Name = input.Name };
        input.ApplyTo(component);
        db.Components.Add(component);
        await db.SaveChangesAsync(ct);
        return (await FindAsync(component.Id, ct))!;
    }

    public async Task<CatalogItem?> ReplaceAsync(int id, ComponentInput input, CancellationToken ct)
    {
        var component = await db.Components.SingleOrDefaultAsync(c => c.Id == id, ct);
        if (component is null) return null;
        if (component.Category != input.Category &&
            await db.Set<BuildSelection>().AnyAsync(s => s.ComponentId == id, ct))
            throw new SelectedComponentException();
        if (component.Origin is { } source)
        {
            // Keep the import key reserved. Never attribute a manual revision to the dataset.
            if (component.BrandId != input.BrandId || component.Category != input.Category ||
                component.Name != input.Name.Trim()) component.Image = null;
            component.Origin = source with
            {
                IsLocallyEdited = true, SpecificationSourceUrl = null,
                ReferencePriceDate = null, ReferencePriceSourceUrl = null
            };
        }
        input.ApplyTo(component);
        await db.SaveChangesAsync(ct);
        return await FindAsync(id, ct);
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct) =>
        await db.Components.Where(c => c.Id == id).ExecuteDeleteAsync(ct) == 1;
}
