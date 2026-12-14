using RigWorks.Application.Builds;
using RigWorks.Application.Catalog;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;
using static RigWorks.Domain.Enums.ComponentCategory;
using static RigWorks.Application.Builds.CheckStatus;

namespace RigWorks.Tests;

public sealed class BuildEvaluatorTests
{
    private static CatalogItem Part(ComponentCategory category, int id, decimal? price = 2.50m) =>
        new(id, "Sample", new(1, "Sample"), category, price, null, null, null, null, null, null, null, null, null, null);

    private static CheckStatus Status(Evaluation result, string rule) =>
        Assert.Single(result.Checks, c => c.RuleId == rule).Status;

    [Fact]
    public void Aggregate_limits_price_power_and_case_fans_respect_quantities()
    {
        SelectedPart[] parts =
        [
            new(Part(Cpu, 1) with { Cpu = new("A", 4, 65) }, 1),
            new(Part(Gpu, 2) with { Gpu = new(null, 8, 320, 200, 2, 0) }, 1),
            new(Part(Motherboard, 3) with { Motherboard = new("A", MemoryGeneration.Ddr5, 4, 64,
                "ATX", ["SATA"], ["M.2"], 2) }, 1),
            new(Part(Memory, 4) with { Memory = new(MemoryGeneration.Ddr5, 2, 16, 6000) }, 2),
            new(Part(Memory, 5) with { Memory = new(MemoryGeneration.Ddr5, 1, 8, 5200) }, 1),
            new(Part(Storage, 6) with { Storage = new(500, "SATA", "M.2", "SSD", null) }, 3),
            new(Part(Case, 7) with { Case = new(null, ["ATX"], 320, 155, 140, 240, null, null, ["SFX"]) }, 1),
            new(Part(PowerSupply, 8) with { PowerSupply = new(400, "SFX", null, null, 1, null, 150) }, 1),
            new(Part(CaseFan, 9) with { Cooling = new(null, null, null, 1200, CoolingKind.CaseFan, 2, FansPerPack: 3) }, 3)
        ];
        var result = BuildEvaluator.Evaluate(parts, 34.99m);
        Assert.False(result.IsComplete);
        Assert.Equal(new BuildTotals(72, 5, 3, 1500, 9), result.Totals);
        Assert.Equal(new PriceSummary(35, true, 34.99m, -0.01m, true), result.Price);
        Assert.Equal(new PowerSummary(387, 484, 400), result.Power);
        foreach (var id in new[] { "memory.slots", "memory.capacity", "storage.count", "psu.length", "psu.connectors" })
            Assert.Equal(Incompatible, Status(result, id));
        Assert.Equal(Warning, Status(result, "memory.kits"));
        Assert.Equal(Warning, Status(result, "psu.capacity"));
        Assert.Equal(NotApplicable, Status(result, "cooler.socket"));
        Assert.Equal(Compatible, Status(result, "gpu.length"));
        Assert.Equal(Compatible, Status(result, "storage.interface"));
        var cooler = new SelectedPart(Part(CpuCooler, 10) with { Cooling = new(["A"], 156, null, null, CoolingKind.CpuCooler) }, 1);
        var full = BuildEvaluator.Evaluate([.. parts, cooler], 37.5m);
        Assert.True(full.IsComplete);
        Assert.False(full.Price.IsOverBudget);
        Assert.Equal(Incompatible, Status(full, "cooler.height"));
        Assert.Equal(Compatible, Status(full, "cooler.socket"));
    }

    [Fact]
    public void Unknown_prices_and_specs_do_not_imply_a_match_or_affordability()
    {
        SelectedPart[] parts = [new(Part(Cpu, 1, null), 1), new(Part(Motherboard, 2), 1), new(Part(Gpu, 3), 1)];
        var partial = BuildEvaluator.Evaluate(parts, 20);
        Assert.Equal(new PriceSummary(5, false, 20, null, null), partial.Price);
        Assert.Null(partial.Power.EstimatedWatts);
        Assert.Equal(InsufficientData, Status(partial, "cpu.socket"));
        Assert.True(BuildEvaluator.Evaluate(parts, 4).Price.IsOverBudget);
        Assert.All(BuildEvaluator.Evaluate([], null).Slots, slot => Assert.Empty(slot.Parts));
    }
}
