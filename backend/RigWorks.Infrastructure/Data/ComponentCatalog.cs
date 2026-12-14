using Microsoft.EntityFrameworkCore;
using RigWorks.Application.Catalog;
using RigWorks.Domain.Entities;

namespace RigWorks.Infrastructure.Data;

public sealed class ComponentCatalog(RigWorksDbContext db) : IComponentCatalog
{
    public Task<List<BrandSummary>> GetBrandsAsync(CancellationToken ct) =>
        db.Brands.AsNoTracking().OrderBy(b => b.Name)
            .Select(b => new BrandSummary(b.Id, b.Name)).ToListAsync(ct);

    public Task<bool> BrandExistsAsync(int id, CancellationToken ct) =>
        db.Brands.AnyAsync(b => b.Id == id, ct);

    internal static IQueryable<CatalogItem> Project(IQueryable<Component> query) =>
        query.AsNoTracking().Select(c => new CatalogItem(c.Id, c.Name,
            new BrandSummary(c.BrandId, c.Brand.Name), c.Category, c.Price, c.Cpu, c.Motherboard, c.Memory,
            c.Gpu, c.Storage, c.PowerSupply, c.Case, c.Cooling, c.Origin, c.Image));

    public Task<CatalogItem?> FindAsync(int id, CancellationToken ct) =>
        Project(db.Components.Where(c => c.Id == id)).SingleOrDefaultAsync(ct);

    public async Task<CatalogPage> SearchAsync(CatalogQuery query, CancellationToken ct)
    {
        var items = db.Components.AsQueryable();
        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            items = items.Where(c => c.Name.Contains(term) || c.Brand.Name.Contains(term));
        }
        if (query.Category is { } category) items = items.Where(c => c.Category == category);
        if (query.BrandId is { } brandId) items = items.Where(c => c.BrandId == brandId);
        if (query.MinPrice is { } min) items = items.Where(c => c.Price >= min);
        if (query.MaxPrice is { } max) items = items.Where(c => c.Price <= max);

        var count = await items.CountAsync(ct);
        var ordered = query.Sort switch
        {
            ComponentSort.PriceAsc => items.OrderBy(c => c.Price == null).ThenBy(c => c.Price),
            ComponentSort.PriceDesc => items.OrderBy(c => c.Price == null).ThenByDescending(c => c.Price),
            ComponentSort.NameDesc => items.OrderByDescending(c => c.Name),
            _ => items.OrderBy(c => c.Name)
        };
        var page = ordered.ThenBy(c => c.Id).Skip((query.Page - 1) * query.PageSize).Take(query.PageSize);
        return new CatalogPage(await Project(page).ToListAsync(ct), query.Page, query.PageSize, count);
    }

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
        if (component.Cooling?.Kind != input.Cooling?.Kind &&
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
