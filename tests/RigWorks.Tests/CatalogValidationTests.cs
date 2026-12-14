using System.ComponentModel.DataAnnotations;
using RigWorks.Application.Catalog;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;

namespace RigWorks.Tests;

public sealed class CatalogValidationTests
{
    private static bool Valid(object value) =>
        Validator.TryValidateObject(value, new ValidationContext(value), new List<ValidationResult>(), true);

    [Fact]
    public void Hardware_dimensions_lists_and_connectors_are_validated()
    {
        static ComponentInput Sample(CaseSpecifications specs) => new()
        {
            BrandId = 1, Name = "Case", Category = ComponentCategory.Case, Case = specs
        };
        var spec = new CaseSpecifications(null, ["Mini ITX"], 300.5m, null, null, null, null, null);
        Assert.True(Valid(Sample(spec)));
        Assert.False(Valid(Sample(spec with { MaxGpuLengthMm = 1.234m })));
        Assert.False(Valid(Sample(spec with { MotherboardFormFactors = [" "] })));
        Assert.False(Valid(new ComponentInput
        {
            BrandId = 1, Name = "PSU", Category = ComponentCategory.PowerSupply,
            PowerSupply = new(750, "ATX", null, null, -1, null)
        }));
        Assert.False(Valid(new ComponentInput
        {
            BrandId = 1, Name = "GPU", Category = ComponentCategory.Gpu,
            Cooling = new(["AM5"], 100, null, null)
        }));
    }

    [Fact]
    public void Fan_specs_must_match_category_and_package_size()
    {
        static ComponentInput Sample(ComponentCategory category, CoolingSpecifications specs) => new()
        {
            BrandId = 1, Name = "Fan", Category = category, Cooling = specs
        };
        var pack = new CoolingSpecifications(null, null, null, 1500, FansPerPack: 3);
        Assert.True(Valid(Sample(ComponentCategory.CaseFan, pack)));
        Assert.False(Valid(Sample(ComponentCategory.CpuCooler, pack)));
        Assert.False(Valid(Sample(ComponentCategory.CaseFan, pack with { Kind = CoolingKind.CpuCooler })));
        Assert.False(Valid(Sample(ComponentCategory.CaseFan, pack with { FansPerPack = 0 })));
        Assert.False(Valid(Sample(ComponentCategory.CaseFan, pack with { SupportedSockets = ["AM5"] })));
    }

    [Fact]
    public void Query_requires_ordered_prices_and_bounded_pages()
    {
        Assert.True(Valid(new CatalogQuery { MinPrice = 0, MaxPrice = 0, PageSize = 100 }));
        Assert.False(Valid(new CatalogQuery { Page = 0 }));
        Assert.False(Valid(new CatalogQuery { PageSize = 101 }));
        Assert.False(Valid(new CatalogQuery { MinPrice = 1, MaxPrice = 0 }));
        Assert.False(Valid(new CatalogQuery { MinPrice = -1 }));
        Assert.False(Valid(new CatalogQuery { Category = (ComponentCategory)0 }));
        Assert.False(Valid(new CatalogQuery { Sort = (ComponentSort)88 }));
    }

    [Fact]
    public void Prices_preserve_unknown_and_free_but_reject_invalid_amounts()
    {
        static ComponentInput Sample(decimal? price) =>
            new() { Name = "Sample GPU", BrandId = 1, Category = ComponentCategory.Gpu, Price = price };

        Assert.True(Valid(Sample(null)));
        Assert.True(Valid(Sample(0)));
        Assert.True(Valid(Sample(123.45m)));
        Assert.False(Valid(Sample(-0.01m)));
        Assert.False(Valid(Sample(3.141m)));
        Assert.False(Valid(Sample(decimal.MaxValue)));
    }

    [Fact]
    public void Specifications_are_optional_but_must_match_category_and_units()
    {
        static ComponentInput Sample(CpuSpecifications specs, ComponentCategory category = ComponentCategory.Cpu) =>
            new() { Name = "Sample CPU", BrandId = 1, Category = category, Cpu = specs };

        Assert.True(Valid(Sample(new(null, null, null))));
        Assert.False(Valid(Sample(new("SAMPLE-A", 6, 65), ComponentCategory.Memory)));
        Assert.False(Valid(Sample(new("   ", 6, 65))));
        Assert.False(Valid(Sample(new(null, 0, null))));
        Assert.False(Valid(Sample(new(null, 8, -1))));
        Assert.False(Valid(new ComponentInput
        {
            Name = "Sample memory", BrandId = 1, Category = ComponentCategory.Memory,
            Memory = new MemorySpecifications(null, 2, 0, 3200)
        }));
        Assert.False(Valid(new ComponentInput
        {
            Name = "Sample board", BrandId = 1, Category = ComponentCategory.Motherboard,
            Motherboard = new MotherboardSpecifications(null, null, -1, 64)
        }));
    }
}
