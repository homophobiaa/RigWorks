using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;

namespace RigWorks.Application.Catalog;

public sealed record BrandSummary(int Id, string Name);

public sealed record CatalogItem(int Id, string Name, BrandSummary Brand, ComponentCategory Category,
    decimal? Price, CpuSpecifications? Cpu, MotherboardSpecifications? Motherboard, MemorySpecifications? Memory,
    GpuSpecifications? Gpu, StorageSpecifications? Storage, PowerSupplySpecifications? PowerSupply,
    CaseSpecifications? Case, CoolingSpecifications? Cooling, CatalogOrigin? Origin, ProductImage? Image);

public sealed record CatalogPage(IReadOnlyList<CatalogItem> Items, int Page, int PageSize, int TotalCount);

public sealed class SelectedComponentException : Exception;

public interface IComponentCatalog
{
    Task<List<BrandSummary>> GetBrandsAsync(CancellationToken ct);
    Task<CatalogPage> SearchAsync(CatalogQuery query, CancellationToken ct);
    Task<CatalogItem?> FindAsync(int id, CancellationToken ct);
    Task<bool> BrandExistsAsync(int id, CancellationToken ct);
    Task<CatalogItem> CreateAsync(ComponentInput input, CancellationToken ct);
    Task<CatalogItem?> ReplaceAsync(int id, ComponentInput input, CancellationToken ct);
    Task<bool> DeleteAsync(int id, CancellationToken ct);
}
