using RigWorks.Application.Builds;
using RigWorks.Application.Catalog;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;
using static RigWorks.Domain.Enums.ComponentCategory;

namespace RigWorks.Tests;

// Fictional products throughout. Names only imitate how real model names are written.
public sealed class CatalogBrowsingTests
{
    private static readonly BrandSummary Northwind = new(1, "Northwind"), Asterion = new(2, "Asterion");
    private static int nextId = 100;

    private static CatalogItem Item(ComponentCategory category, string name, BrandSummary? brand = null, decimal? price = 100) =>
        new(Interlocked.Increment(ref nextId), name, brand ?? Northwind, category, price,
            null, null, null, null, null, null, null, null, null, null);

    private static readonly CatalogItem
        Fast = Item(Cpu, "Vela 7 9800Q3D", price: 480) with { Cpu = new("ZM5", 8, 120) },
        Budget = Item(Cpu, "Vela 5 5600", price: 130) with { Cpu = new("ZM4", 6, 65) },
        Unlisted = Item(Cpu, "Vela 3 4100", price: null) with { Cpu = new(null, 4, null) },
        Flagship = Item(Gpu, "Aurora OC GeoForce RTQ 7090 32 GB", Asterion, 2400) with { Gpu = new("GeoForce RTQ 7090", 32, 340, 575) },
        Midrange = Item(Gpu, "Windstorm GeoForce RTQ 7070 12 GB", Northwind, 600) with { Gpu = new("GeoForce RTQ 7070", 12, 250, 250) },
        NewBoard = Item(Motherboard, "Q650M Plus WIFI", Asterion, 180) with { Motherboard = new("ZM5", MemoryGeneration.Ddr5, 2, 96, "MicroATX") },
        OldBoard = Item(Motherboard, "Prime Q550-A", Asterion, 110) with { Motherboard = new("ZM4", MemoryGeneration.Ddr4, 4, 128, "ATX") },
        MysteryBoard = Item(Motherboard, "Mystery Board", Northwind, 90) with { Motherboard = new(null, null, null, null) },
        Kit = Item(Memory, "Tempest 32 GB DDR5-6000 CL30 (2 x 16GB)", price: 120) with { Memory = new(MemoryGeneration.Ddr5, 2, 16, 6000, 30) },
        OldKit = Item(Memory, "Tempest 16 GB DDR4-3200 CL16 (2 x 8GB)", price: 60) with { Memory = new(MemoryGeneration.Ddr4, 2, 8, 3200, 16) },
        Drive = Item(Storage, "Glacier Pro 2 TB", price: 150) with { Storage = new(2000, "M.2 PCIe 4.0 X4", "M.2-2280", "SSD", null) },
        Disk = Item(Storage, "Granite 4 TB", price: 90) with { Storage = new(4000, "SATA 6.0 Gb/s", "3.5\"", "HDD", 5400) },
        Supply = Item(PowerSupply, "Volt GX 850 W", Asterion, 130) with { PowerSupply = new(850, "ATX", "80+ Gold", "Full", null, null) },
        SmallSupply = Item(PowerSupply, "Volt SX 550 W", Asterion, 70) with { PowerSupply = new(550, "SFX", "80+ Bronze", "No", null, null) };

    private static readonly CatalogItem[] Catalog =
        [Fast, Budget, Unlisted, Flagship, Midrange, NewBoard, OldBoard, MysteryBoard, Kit, OldKit, Drive, Disk, Supply, SmallSupply];

    private static BrowseResult Browse(BrowseQuery query, params SelectedPart[] build) =>
        CatalogBrowser.Browse(Catalog, build, query);

    private static string[] Found(string search) =>
        Browse(new() { Search = search, PageSize = 100 }).Items.Select(i => i.Component.Name).ToArray();

    [Theory]
    [InlineData("9800q3d", "Vela 7 9800Q3D")]
    [InlineData("vela 9800", "Vela 7 9800Q3D")]
    [InlineData("RTQ7090", "Aurora OC GeoForce RTQ 7090 32 GB")]
    [InlineData("7090 asterion", "Aurora OC GeoForce RTQ 7090 32 GB")]
    [InlineData("32gb ddr5", "Tempest 32 GB DDR5-6000 CL30 (2 x 16GB)")]
    [InlineData("850w gold", "Volt GX 850 W")]
    [InlineData("2tb nvme", "Glacier Pro 2 TB")]
    [InlineData("geofroce 7070", "Windstorm GeoForce RTQ 7070 12 GB")]
    [InlineData("  Q650m-PLUS,wifi ", "Q650M Plus WIFI")]
    public void Search_forgives_spacing_punctuation_order_and_small_typing_errors(string search, string expected) =>
        Assert.Equal([expected], Found(search));

    [Fact]
    public void Search_reads_specifications_and_never_guesses_model_numbers()
    {
        Assert.Equal(["Q650M Plus WIFI", "Vela 7 9800Q3D"], Found("zm5").Order());
        Assert.Empty(Found("7080"));
        // A prefix is enough for a word, but not for a model number.
        Assert.Equal(4, Found("zm").Length);
        Assert.Empty(Found("70"));
        var relaxed = Browse(new() { Search = "tempest 64gb" });
        Assert.True(relaxed.IsApproximate);
        Assert.Equal(2, relaxed.TotalCount);
        Assert.False(Browse(new() { Search = "tempest" }).IsApproximate);
    }

    [Fact]
    public void Filters_count_each_choice_with_the_other_filters_applied()
    {
        var all = Browse(new() { Category = Cpu });
        var socket = Assert.Single(all.Facets, f => f.Key == "socket");
        Assert.Equal([("ZM4", 1), ("ZM5", 1)], socket.Options.Select(o => (o.Value, o.Count)).OrderBy(o => o.Value));
        Assert.Equal(1, socket.Unknown);
        Assert.Equal([("4 cores", 1), ("6 cores", 1), ("8 cores", 1)],
            Assert.Single(all.Facets, f => f.Key == "cores").Options.Select(o => (o.Label, o.Count)));
        var tdp = Assert.Single(all.Facets, f => f.Key == "tdp");
        Assert.Equal((FacetKind.Range, 65m, 120m, "W", 1), (tdp.Kind, tdp.Min!.Value, tdp.Max!.Value, tdp.Unit, tdp.Unknown));
        Assert.Equal(["Northwind"], all.Brands.Select(b => b.Name));

        var filtered = Browse(new()
        {
            Category = Cpu, Options = new() { ["socket"] = ["zm5"] }, Ranges = new() { ["tdp"] = new(100, null) }
        });
        Assert.Equal(["Vela 7 9800Q3D"], filtered.Items.Select(i => i.Component.Name));
        // The socket filter does not narrow its own counts; the power range does.
        Assert.Equal([("ZM4", 0), ("ZM5", 1)],
            Assert.Single(filtered.Facets, f => f.Key == "socket").Options.Select(o => (o.Value, o.Count)).OrderBy(o => o.Value));
        // A product with no recorded value never satisfies an active filter.
        Assert.DoesNotContain(Browse(new() { Category = Cpu, Ranges = new() { ["tdp"] = new(null, 500) } }).Items,
            i => i.Component.Id == Unlisted.Id);
    }

    [Fact]
    public void Brands_and_categories_follow_the_result_set()
    {
        Assert.Equal(["Asterion"], Browse(new() { Category = PowerSupply }).Brands.Select(b => b.Name));
        var everywhere = Browse(new() { Search = "tempest" });
        Assert.Equal([new CategoryCount(Memory, 2)], everywhere.Categories);
        Assert.Empty(everywhere.Facets);
        Assert.Equal(["Aurora OC GeoForce RTQ 7090 32 GB"],
            Browse(new() { Category = Gpu, BrandIds = [Asterion.Id] }).Items.Select(i => i.Component.Name));
    }

    [Fact]
    public void Sorting_keeps_unknown_values_last_in_both_directions()
    {
        string[] Order(string sort, bool descending) =>
            Browse(new() { Category = Cpu, Sort = sort, Descending = descending }).Items.Select(i => i.Component.Name).ToArray();
        Assert.Equal(["Vela 5 5600", "Vela 7 9800Q3D", "Vela 3 4100"], Order("price", false));
        Assert.Equal(["Vela 7 9800Q3D", "Vela 5 5600", "Vela 3 4100"], Order("price", true));
        Assert.Equal(["Vela 7 9800Q3D", "Vela 5 5600", "Vela 3 4100"], Order("tdp", true));
        Assert.Equal(["Vela 7 9800Q3D", "Vela 5 5600", "Vela 3 4100"], Order("cores", true));
        Assert.Contains(Browse(new() { Category = Cpu }).Sorts, s => s is { Key: "cores", DescendingFirst: true });
        var paged = Browse(new() { Category = Cpu, Sort = "name", Page = 2, PageSize = 2 });
        Assert.Equal((3, "Vela 7 9800Q3D"), (paged.TotalCount, Assert.Single(paged.Items).Component.Name));
    }

    [Fact]
    public void A_selected_processor_filters_motherboards_across_the_whole_result_set()
    {
        var build = new SelectedPart(Fast, 1);
        var guided = Browse(new() { Category = Motherboard, PageSize = 1 }, build);
        Assert.Equal(2, guided.TotalCount);
        Assert.Equal("Q650M Plus WIFI", Assert.Single(guided.Items).Component.Name);
        var fit = guided.Fit!;
        Assert.Equal((1, 0, 1, 1, 0, 1), (fit.Passes, fit.Warning, fit.Incompatible, fit.Unverified, fit.NotChecked, fit.Hidden));
        Assert.Equal([Cpu], fit.ComparedWith);

        var everything = Browse(new() { Category = Motherboard, Fit = FitFilter.All }, build);
        Assert.Equal(3, everything.TotalCount);
        var clash = Assert.Single(everything.Items, i => i.Component.Id == OldBoard.Id).Fit!;
        Assert.Equal(FitStatus.Incompatible, clash.Status);
        Assert.Contains("ZM5", clash.Summary);
        // Missing specifications are reported as unverified, never as a pass, and stay visible by default.
        var unknown = Assert.Single(everything.Items, i => i.Component.Id == MysteryBoard.Id).Fit!;
        Assert.Equal((FitStatus.Unverified, 0, 1), (unknown.Status, unknown.Passed, unknown.Unverified));
        Assert.Equal(["Q650M Plus WIFI"],
            Browse(new() { Category = Motherboard, Fit = FitFilter.VerifiedOnly }, build).Items.Select(i => i.Component.Name));
    }

    [Fact]
    public void Fit_replaces_a_single_slot_and_adds_to_a_multiple_slot()
    {
        SelectedPart[] build = [new(Budget, 1), new(NewBoard, 1), new(Kit, 1)];
        // Another processor is judged in place of the selected one, not alongside it.
        Assert.Equal(FitStatus.Passes, CandidateEvaluator.Fit(Fast, build).Status);
        Assert.Equal(FitStatus.Incompatible, CandidateEvaluator.Fit(Budget, build).Status);
        // Another kit is judged as an addition: two more modules do not fit a two-slot board.
        var second = CandidateEvaluator.Fit(OldKit, build);
        Assert.Equal(FitStatus.Incompatible, second.Status);
        Assert.Contains(second.Checks, c => c.RuleId == "memory.slots" && c.Status == CheckStatus.Incompatible);
        // The kit already in the build is judged as it stands.
        var same = CandidateEvaluator.Fit(Kit, build);
        Assert.Equal((FitStatus.Passes, 0), (same.Status, same.Unverified));
        // Nothing selected bears on a power supply yet.
        Assert.Equal(FitStatus.NotChecked, CandidateEvaluator.Fit(Supply, build).Status);
        Assert.Null(Browse(new() { Category = PowerSupply }, build).Fit);
        // What a list was checked against never names the part being replaced, only parts that stay beside it.
        Assert.Equal([Motherboard], Browse(new() { Category = Cpu, Fit = FitFilter.All }, build).Fit!.ComparedWith);
        // A kit already selected stays beside another kit, so memory is checked against it as well as the board.
        Assert.Equal([Motherboard, Memory], Browse(new() { Category = Memory, Fit = FitFilter.All }, build).Fit!.ComparedWith);
        Assert.Equal([Motherboard],
            Browse(new() { Category = Memory, Fit = FitFilter.All }, new SelectedPart(NewBoard, 1)).Fit!.ComparedWith);
        Assert.Null(Browse(new() { Category = Motherboard }).Items[0].Fit);
    }

    [Fact]
    public void Ids_return_the_named_products_with_their_fit_and_quantity()
    {
        var compared = Browse(new() { Ids = [OldKit.Id, Kit.Id, 999_999], Search = "ignored" }, new(NewBoard, 1), new(Kit, 2));
        Assert.Equal([OldKit.Id, Kit.Id], compared.Items.Select(i => i.Component.Id));
        Assert.Equal([0, 2], compared.Items.Select(i => i.InBuild));
        Assert.Equal(FitStatus.Incompatible, compared.Items[0].Fit!.Status);
    }

    [Fact]
    public void A_stale_configuration_never_breaks_browsing()
    {
        SelectionInput Row(CatalogItem item, ComponentCategory? category = null, int quantity = 1) =>
            new() { Category = category ?? item.Category, ComponentId = item.Id, Quantity = quantity };
        var parts = SelectedPart.Resolve(
            [Row(Fast), Row(Budget), Row(Kit, quantity: 3), Row(OldKit, Cpu), new() { Category = Gpu, ComponentId = 5 }], Catalog);
        Assert.Equal([(Fast.Id, 1), (Kit.Id, 3)], parts.Select(p => (p.Component.Id, p.Quantity)));
    }

    [Theory]
    [InlineData("Prime Q550-A", "Q550")]
    [InlineData("Q650M Plus WIFI", "Q650")]
    [InlineData("ROG STRIX X870E-E", "X870E")]
    [InlineData("H610M-HDV/M.2+ D5", "H610")]
    [InlineData("Mystery Board", null)]
    public void Board_chipset_is_read_from_the_recorded_name_only(string name, string? chipset) =>
        Assert.Equal(chipset, CatalogFacets.BoardChipset(name));
}
