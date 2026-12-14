using RigWorks.Application.Builds;
using RigWorks.Application.Catalog;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;
using static RigWorks.Application.Builds.CheckStatus;
using static RigWorks.Domain.Enums.ComponentCategory;

namespace RigWorks.Tests;

public sealed class CompatibilityMessagesTests
{
    private static int nextId;

    private static SelectedPart Part(ComponentCategory category, Func<CatalogItem, CatalogItem> with, int quantity = 1) =>
        new(with(new(Interlocked.Increment(ref nextId), "Sample", new(1, "Sample"), category, 10,
            null, null, null, null, null, null, null, null, null, null)), quantity);

    private static SelectedPart Card(int length) => Part(Gpu, i => i with { Gpu = new(null, 8, length, 200) });
    private static SelectedPart Chassis(decimal gpu, string? note, int cooler = 160, int? psu = 200, string[]? boards = null) =>
        Part(Case, i => i with { Case = new(null, boards ?? ["ATX", "MicroATX"], gpu, cooler, psu, null, null, note) });

    private static CompatibilityCheck Check(string rule, params SelectedPart[] parts) =>
        Assert.Single(BuildEvaluator.Evaluate(parts, null).Checks, c => c.RuleId == rule);

    // The notes are the kinds recorded in the catalog; the figures here are invented.
    [Theory]
    [InlineData(304, 455.7, "as-shipped, no parts removed", Compatible)]
    [InlineData(304, 400, "as shipped", Compatible)]
    [InlineData(304, 400, "fits with standard configuration", Compatible)]
    [InlineData(304, 375, "with the front fans installed", Compatible)]
    [InlineData(304, 365, "365mm GPU length with front fan mounted", Compatible)]
    [InlineData(280, 290, "290mm with stock HDD cage/storage layout installed; up to 470mm with cage removed in open layout", Compatible)]
    [InlineData(304, 355, "355mm with front fans, drops to 300mm with a 360mm front radiator installed", Compatible)]
    [InlineData(304, 380, "380 mm with front radiator, up to 413 mm without.", Compatible)]
    [InlineData(304, 415, "GPU thickness limited to 3 slots if a 25mm bottom fan is installed", Compatible)]
    [InlineData(304, 365, "rear fans fit single-slot cards only", Compatible)]
    [InlineData(304, 455, "PSU length figure is with cables and HDD installed (300mm); without HDD up to 470mm", Compatible)]
    [InlineData(304, 347, "with HDD cages removed", Warning)]
    [InlineData(304, 430, "without the front fans installed", Warning)]
    [InlineData(170, 197, "low-profile single-slot cards only", Warning)]
    [InlineData(304, 290, "290mm with stock HDD cage/storage layout installed; up to 470mm with cage removed in open layout", Warning)]
    [InlineData(480, 290, "290mm with stock HDD cage/storage layout installed; up to 470mm with cage removed in open layout", Incompatible)]
    [InlineData(304, 300, "as shipped", Incompatible)]
    [InlineData(304, 300, null, Incompatible)]
    public void A_clearance_note_warns_only_when_it_changes_the_answer(int card, double clearance, string? note, CheckStatus expected)
    {
        var check = Check("gpu.length", Card(card), Chassis((decimal)clearance, note));
        Assert.Equal(expected, check.Status);
        Assert.Equal(new CheckMeasure("Card length", card, "Case clearance", (decimal)clearance, "mm"), check.Measure);
        // The note stays available as context whenever it concerns the card.
        if (note != null && !note.StartsWith("PSU")) Assert.Contains(note.TrimEnd('.'), check.Note);
        else Assert.Null(check.Note);
        Assert.DoesNotContain("conditional", check.Message);
    }

    [Fact]
    public void A_note_applies_only_to_the_measurement_it_describes()
    {
        const string note = "Cooler clearance ranges from 48 to 77 mm depending on GPU thickness and spine position. A 120 mm radiator limits GPU length to 200 mm.";
        var chassis = Chassis(322, note, cooler: 77, psu: 130);
        var cooler = Part(CpuCooler, i => i with { Cooling = new(["A"], 60, null, null, CoolingKind.CpuCooler) });
        var supply = Part(PowerSupply, i => i with { PowerSupply = new(600, "SFX", null, null, null, null, 125) });
        var height = Check("cooler.height", cooler, chassis);
        Assert.Equal(Warning, height.Status);
        Assert.StartsWith("Case note: Cooler clearance ranges", height.Note);
        Assert.DoesNotContain("radiator", height.Note);
        Assert.Equal(Compatible, Check("gpu.length", Card(300), chassis).Status);
        var length = Check("psu.length", supply, chassis);
        Assert.Equal((Compatible, null), (length.Status, length.Note));
        Assert.Equal("125 mm power supply in 130 mm of clearance, 5 mm to spare.", length.Message);
    }

    [Fact]
    public void Checks_explain_themselves_in_plain_language_with_structured_values()
    {
        var cpu = Part(Cpu, i => i with { Cpu = new("A", 8, 105) });
        var board = Part(Motherboard, i => i with { Motherboard = new("B", MemoryGeneration.Ddr5, 2, 64, "ATX") });
        var kit = Part(Memory, i => i with { Memory = new(MemoryGeneration.Ddr4, 2, 16, 3200) }, 2);
        var socket = Check("cpu.socket", cpu, board, kit);
        Assert.Equal(("Processor socket", Incompatible, "The processor uses socket A, but the motherboard is socket B."),
            (socket.Title, socket.Status, socket.Message));
        Assert.Equal([new CheckFact("Processor", "A"), new CheckFact("Motherboard", "B")], socket.Facts);
        Assert.Equal("This kit is DDR4, but the motherboard takes DDR5.", Check("memory.generation", board, kit).Message);
        var slots = Check("memory.slots", board, kit);
        Assert.Equal((Incompatible, new CheckMeasure("Modules", 4, "Memory slots", 2, "slots")), (slots.Status, slots.Measure));
        Assert.Equal("64 GiB of memory, within the motherboard's 64 GiB limit.", Check("memory.capacity", board, kit).Message);

        var waiting = Check("gpu.length", cpu);
        Assert.Equal((NotApplicable, "Add a graphics card and a case to run this check."), (waiting.Status, waiting.Message));
        Assert.Equal([Gpu, Case], waiting.Missing);
        var unknown = Check("cpu.socket", cpu, Part(Motherboard, i => i with { Motherboard = new(null, null, null, null) }));
        Assert.Equal((InsufficientData, "The motherboard's socket isn't recorded."), (unknown.Status, unknown.Message));
    }

    [Fact]
    public void Repeating_one_kit_passes_with_a_note_and_mixing_kits_warns()
    {
        CatalogItem Kit(CatalogItem i, MemoryGeneration generation) => i with { Memory = new(generation, 2, 8, 3200) };
        var same = Check("memory.kits", Part(Memory, i => Kit(i, MemoryGeneration.Ddr4), 2));
        Assert.Equal(Compatible, same.Status);
        Assert.NotNull(same.Note);
        Assert.Equal(Warning, Check("memory.kits",
            Part(Memory, i => Kit(i, MemoryGeneration.Ddr4)), Part(Memory, i => Kit(i, MemoryGeneration.Ddr4))).Status);
        Assert.Equal(Incompatible, Check("memory.kits",
            Part(Memory, i => Kit(i, MemoryGeneration.Ddr4)), Part(Memory, i => Kit(i, MemoryGeneration.Ddr5))).Status);
    }

    [Theory]
    [InlineData("MicroATX", Compatible)]
    [InlineData("Mini ITX", Warning)]
    [InlineData("E-ATX", Incompatible)]
    [InlineData("Custom", Warning)]
    public void Board_size_uses_how_standard_formats_nest(string format, CheckStatus expected) =>
        Assert.Equal(expected, Check("board.formFactor",
            Part(Motherboard, i => i with { Motherboard = new("A", null, 4, 64, format) }), Chassis(300, null)).Status);

    [Theory]
    [InlineData(360, 360, null, Compatible)]
    [InlineData(240, 360, null, Compatible)]
    [InlineData(280, 360, null, Warning)]
    [InlineData(280, null, 280, Compatible)]
    [InlineData(420, 360, 280, Warning)]
    [InlineData(240, null, null, InsufficientData)]
    public void A_listed_radiator_mount_is_a_pass_not_a_warning(int radiator, int? front, int? top, CheckStatus expected)
    {
        var cooler = Part(CpuCooler, i => i with { Cooling = new(null, null, radiator, null, CoolingKind.CpuCooler) });
        var chassis = Part(Case, i => i with { Case = new(null, null, 300, 160, null, front, top, null) });
        Assert.Equal(expected, Check("cooler.radiator", cooler, chassis).Status);
        Assert.Equal(NotApplicable, Check("cooler.height", cooler, chassis).Status);
    }

    [Fact]
    public void Power_capacity_reports_the_estimate_against_the_rating()
    {
        var cpu = Part(Cpu, i => i with { Cpu = new("A", 8, 100) });
        var gpu = Part(Gpu, i => i with { Gpu = new(null, 8, 300, 240) });
        CompatibilityCheck With(int watts) =>
            Check("psu.capacity", cpu, gpu, Part(PowerSupply, i => i with { PowerSupply = new(watts, null, null, null, null, null) }));
        var ample = With(750);
        Assert.Equal((Compatible, new CheckMeasure("Estimated draw", 400, "Supply rating", 750, "W")), (ample.Status, ample.Measure));
        Assert.Equal([new CheckFact("Recommended rating", "500 W")], ample.Facts);
        Assert.Equal(Warning, With(450).Status);
        Assert.Equal(Warning, With(350).Status);
        Assert.Contains("estimate", ample.Note);
    }
}
