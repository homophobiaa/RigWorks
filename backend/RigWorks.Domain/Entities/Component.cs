using RigWorks.Domain.Enums;

namespace RigWorks.Domain.Entities;

public sealed class Component
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public int BrandId { get; set; }
    public ComponentCategory Category { get; set; }

    /// <summary>Entered price in EUR; null means unknown, not free.</summary>
    public decimal? Price { get; set; }

    public CpuSpecifications? Cpu { get; set; }
    public MotherboardSpecifications? Motherboard { get; set; }
    public MemorySpecifications? Memory { get; set; }

    public GpuSpecifications? Gpu { get; set; }
    public StorageSpecifications? Storage { get; set; }
    public PowerSupplySpecifications? PowerSupply { get; set; }
    public CaseSpecifications? Case { get; set; }
    public CoolingSpecifications? Cooling { get; set; }
    public CatalogOrigin? Origin { get; set; }
    public ProductImage? Image { get; set; }

    public Brand Brand { get; set; } = null!;
}
