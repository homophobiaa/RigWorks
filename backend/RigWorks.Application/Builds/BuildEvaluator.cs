using System.Globalization;
using RigWorks.Application.Catalog;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;
using static RigWorks.Application.Builds.CheckStatus;
using static RigWorks.Domain.Enums.ComponentCategory;

namespace RigWorks.Application.Builds;

public static class BuildEvaluator
{
    private static readonly Dictionary<string, string> Titles = new()
    {
        ["cpu.socket"] = "Processor socket",
        ["memory.generation"] = "Memory type",
        ["memory.slots"] = "Memory slots",
        ["memory.capacity"] = "Memory capacity",
        ["memory.kits"] = "Memory kits",
        ["board.formFactor"] = "Motherboard size",
        ["gpu.length"] = "Graphics card length",
        ["psu.formFactor"] = "Power supply size",
        ["psu.length"] = "Power supply length",
        ["cooler.socket"] = "Cooler mounting",
        ["cooler.height"] = "Cooler height",
        ["cooler.radiator"] = "Radiator mount",
        ["storage.interface"] = "Drive connection",
        ["storage.formFactor"] = "Drive size",
        ["storage.count"] = "Drive count",
        ["psu.connectors"] = "Graphics power connectors",
        ["psu.capacity"] = "Power supply capacity"
    };

    private static readonly Dictionary<ComponentCategory, string> Nouns = new()
    {
        [Cpu] = "a processor", [Gpu] = "a graphics card", [Motherboard] = "a motherboard", [Memory] = "memory",
        [Storage] = "a storage drive", [PowerSupply] = "a power supply", [Case] = "a case",
        [CpuCooler] = "a CPU cooler", [CaseFan] = "case fans"
    };

    private static int FanCount(SelectedPart part) => part.Quantity * (part.Component.Cooling?.FansPerPack ?? 1);

    public static Evaluation Evaluate(SelectedPart[] parts, decimal? budget)
    {
        var groups = parts.OrderBy(p => p.Component.Id).ToLookup(p => p.Component.Category);
        var slots = Enum.GetValues<ComponentCategory>().Select(category =>
        {
            var lines = groups[category].ToArray();
            var filled = lines.Length > 0;
            return new BuildSlot(category, lines, filled);
        }).ToArray();
        var total = parts.Sum(p => (p.Component.Price ?? 0m) * p.Quantity);
        var priced = parts.All(p => p.Component.Price.HasValue);
        bool? over = budget == null ? null : total > budget ? true : priced ? false : null;
        var price = new PriceSummary(total, priced, budget, priced ? budget - total : null, over);

        CatalogItem? Single(ComponentCategory category) => groups[category].SingleOrDefault()?.Component;
        var cpu = Single(Cpu)?.Cpu;
        var board = Single(Motherboard)?.Motherboard;
        var gpu = Single(Gpu)?.Gpu;
        var psu = Single(PowerSupply)?.PowerSupply;
        var chassis = Single(Case)?.Case;
        var cooler = groups[CpuCooler].SingleOrDefault()?.Component.Cooling;
        var fans = groups[CaseFan].ToArray();
        var kits = groups[Memory].ToArray();
        var drives = groups[Storage].ToArray();
        long? modules = kits.All(k => k.Component.Memory?.ModuleCount != null)
            ? kits.Sum(k => (long)k.Component.Memory!.ModuleCount!.Value * k.Quantity) : null;
        decimal? capacity = modules.HasValue && kits.All(k => k.Component.Memory?.CapacityPerModuleGiB != null)
            ? kits.Sum(k => (decimal)k.Component.Memory!.ModuleCount!.Value * k.Component.Memory.CapacityPerModuleGiB!.Value * k.Quantity)
            : null;
        long? storage = drives.All(d => d.Component.Storage?.CapacityGB != null)
            ? drives.Sum(d => (long)d.Component.Storage!.CapacityGB!.Value * d.Quantity) : null;
        var totals = new BuildTotals(capacity, modules, drives.Sum(d => d.Quantity), storage, fans.Sum(FanCount));
        var power = Estimate(cpu, gpu, psu, kits, fans, totals);
        var checks = new List<CompatibilityCheck>();

        void Add(string id, ComponentCategory[] categories, int[] ids, Result result, ComponentCategory[] missing) =>
            checks.Add(new(id, Titles[id], categories, ids, result.Status, result.Message, result.Note,
                result.Measure, result.Facts ?? [], missing));

        void Check(string id, Func<Result> evaluate, params ComponentCategory[] categories)
        {
            var involved = categories.SelectMany(category => groups[category]).Select(p => p.Component.Id).ToArray();
            var missing = categories.Where(category => !groups[category].Any()).ToArray();
            Add(id, categories, involved, missing.Length > 0 ? Waiting(missing) : evaluate(), missing);
        }

        // One result per product in a multi-product slot, each against the motherboard.
        void BoardCheck(string id, ComponentCategory category, Func<CatalogItem, Result> evaluate)
        {
            ComponentCategory[] categories = [category, Motherboard];
            if (!groups[category].Any() || !groups[Motherboard].Any())
            {
                Check(id, () => throw new InvalidOperationException(), categories);
                return;
            }
            foreach (var line in groups[category])
                Add(id, categories, [line.Component.Id, Single(Motherboard)!.Id], evaluate(line.Component), []);
        }

        Check("cpu.socket", () => Socket(cpu?.Socket, board?.Socket), Cpu, Motherboard);
        BoardCheck("memory.generation", Memory, kit => MemoryType(kit.Memory?.Generation, board?.MemoryGeneration));
        Check("memory.slots", () => Within(modules, board?.MemorySlots, "Modules", "Memory slots", "slots",
            (used, limit) => $"{Num(used)} of {Num(limit)} memory slots used.",
            (used, limit) => $"{Num(used)} modules won't fit in the motherboard's {Num(limit)} memory slots.",
            "The module count or the motherboard's slot count isn't recorded."), Memory, Motherboard);
        Check("memory.capacity", () => Within(capacity, board?.MaxMemoryGiB, "Installed memory", "Motherboard limit", "GiB",
            (used, limit) => $"{Num(used)} GiB of memory, within the motherboard's {Num(limit)} GiB limit.",
            (used, limit) => $"{Num(used)} GiB is more than the motherboard's {Num(limit)} GiB limit.",
            "The kit's capacity or the motherboard's memory limit isn't recorded."), Memory, Motherboard);
        if (kits.Sum(k => k.Quantity) > 1) Check("memory.kits", () => Kits(kits), Memory);
        Check("board.formFactor", () => BoardSize(board?.FormFactor, chassis?.MotherboardFormFactors), Motherboard, Case);
        Check("gpu.length", () => Clearance(gpu?.LengthMm, chassis?.MaxGpuLengthMm, chassis?.ClearanceNote,
            ClearanceNotes.Subject.GraphicsCard, "card", "Card length", "long",
            "The card's length or the case's graphics card clearance isn't recorded."), Gpu, Case);
        Check("psu.formFactor", () => Listed(psu?.FormFactor, chassis?.PowerSupplyFormFactors,
            value => $"The case takes {value} power supplies.",
            value => $"{value} isn't among the power supply sizes this case lists. Check the case's specifications.",
            psu?.FormFactor == null ? "The power supply's size isn't recorded." : "The power supply sizes this case takes aren't recorded.",
            "Power supply", "Case supports"), PowerSupply, Case);
        Check("psu.length", () => Clearance(psu?.LengthMm, chassis?.MaxPsuLengthMm, chassis?.ClearanceNote,
            ClearanceNotes.Subject.PowerSupply, "power supply", "Supply length", "long",
            psu?.LengthMm == null ? "The power supply's length isn't recorded." : "The case's power supply clearance isn't recorded."), PowerSupply, Case);
        Check("cooler.socket", () => Listed(cpu?.Socket, cooler?.SupportedSockets,
            value => $"The cooler supports socket {value}.",
            value => $"Socket {value} isn't in this cooler's list. It may need a separate mounting kit.",
            cpu?.Socket == null ? "The processor's socket isn't recorded." : "The sockets this cooler supports aren't recorded.",
            "Processor socket", "Cooler supports"), CpuCooler, Cpu);
        Check("cooler.height", () => cooler?.RadiatorSizeMm != null
            ? new(NotApplicable, "Liquid coolers are checked by radiator size, not height.")
            : Clearance(cooler?.HeightMm, chassis?.MaxCpuCoolerHeightMm, chassis?.ClearanceNote,
                ClearanceNotes.Subject.Cooler, "cooler", "Cooler height", "tall",
                cooler?.HeightMm == null ? "The cooler's height isn't recorded." : "The case's cooler clearance isn't recorded."), CpuCooler, Case);
        Check("cooler.radiator", () => Radiator(cooler, chassis), CpuCooler, Case);
        BoardCheck("storage.interface", Storage, drive => Listed(drive.Storage?.Interface, board?.StorageInterfaces,
            value => $"The motherboard has a {value} connection.",
            value => $"{value} isn't among the drive connections recorded for this motherboard.",
            drive.Storage?.Interface == null ? "The drive's connection isn't recorded." : "The motherboard's drive connections aren't recorded.",
            "Drive", "Motherboard supports"));
        BoardCheck("storage.formFactor", Storage, drive => Listed(drive.Storage?.FormFactor, board?.StorageFormFactors,
            value => $"The motherboard takes {value} drives.",
            value => $"{value} isn't among the drive sizes recorded for this motherboard.",
            drive.Storage?.FormFactor == null ? "The drive's size isn't recorded." : "The drive sizes this motherboard takes aren't recorded.",
            "Drive", "Motherboard supports"));
        Check("storage.count", () => Within(totals.DriveCount, board?.MaxStorageDrives, "Drives", "Motherboard connections", "drives",
            (used, limit) => $"{Num(used)} of {Num(limit)} drive connections used.",
            (used, limit) => $"{Num(used)} drives are more than the motherboard's {Num(limit)} connections.",
            "The number of drives this motherboard can connect isn't recorded."), Storage, Motherboard);
        Check("psu.connectors", () => Connectors(gpu, psu), PowerSupply, Gpu);
        Check("psu.capacity", () => Capacity(power), PowerSupply, Cpu, Gpu);
        return new(slots, slots.All(s => s.Category == CaseFan || s.IsFilled), totals, price, power, checks);
    }

    private sealed record Result(CheckStatus Status, string Message, string? Note = null,
        CheckMeasure? Measure = null, CheckFact[]? Facts = null);

    private static Result Unknown(string message) => new(InsufficientData, message);

    private static Result Waiting(ComponentCategory[] missing) =>
        new(NotApplicable, $"Add {string.Join(" and ", missing.Select(category => Nouns[category]))} to run this check.");

    private static string Num(decimal value) => value.ToString("0.##", CultureInfo.InvariantCulture);
    private static string Ddr(MemoryGeneration generation) => generation.ToString().ToUpperInvariant();
    private static bool Same(string first, string second) => first.Trim().Equals(second.Trim(), StringComparison.OrdinalIgnoreCase);

    private static Result Socket(string? cpu, string? board)
    {
        if (cpu == null) return Unknown("The processor's socket isn't recorded.");
        if (board == null) return Unknown("The motherboard's socket isn't recorded.");
        CheckFact[] facts = [new("Processor", cpu), new("Motherboard", board)];
        return Same(cpu, board)
            ? new(Compatible, $"Processor and motherboard both use socket {cpu}.", Facts: facts)
            : new(Incompatible, $"The processor uses socket {cpu}, but the motherboard is socket {board}.", Facts: facts);
    }

    private static Result MemoryType(MemoryGeneration? kit, MemoryGeneration? board)
    {
        if (kit == null) return Unknown("This kit's memory type isn't recorded.");
        if (board == null) return Unknown("The memory type this motherboard takes isn't recorded.");
        CheckFact[] facts = [new("Kit", Ddr(kit.Value)), new("Motherboard", Ddr(board.Value))];
        return kit == board
            ? new(Compatible, $"{Ddr(kit.Value)} memory matches the motherboard.", Facts: facts)
            : new(Incompatible, $"This kit is {Ddr(kit.Value)}, but the motherboard takes {Ddr(board.Value)}.", Facts: facts);
    }

    private static Result Within(decimal? used, decimal? limit, string usedLabel, string limitLabel, string unit,
        Func<decimal, decimal, string> fits, Func<decimal, decimal, string> exceeds, string unknown)
    {
        if (used is not { } value || limit is not { } maximum) return Unknown(unknown);
        var measure = new CheckMeasure(usedLabel, value, limitLabel, maximum, unit);
        return value > maximum
            ? new(Incompatible, exceeds(value, maximum), Measure: measure)
            : new(Compatible, fits(value, maximum), Measure: measure);
    }

    private static Result Kits(SelectedPart[] kits)
    {
        var generations = kits.Select(k => k.Component.Memory?.Generation).OfType<MemoryGeneration>().Distinct().ToArray();
        if (generations.Length > 1)
            return new(Incompatible, $"The selected kits are different memory types ({string.Join(" and ", generations.Select(Ddr))}) and can't be used together.");
        return kits.Length > 1
            ? new(Warning, "Kits from different product lines aren't tested together. They may only run at the slower kit's speed.")
            : new(Compatible, "Several of the same kit.",
                "Separate kits aren't validated as one set, so the rated speed may need tuning in the BIOS.");
    }

    // Standard board formats nest: a case for a larger format also has the mounting points for smaller ones.
    private static readonly string[] BoardFormats = ["miniitx", "microatx", "atx", "eatx"];
    private static int FormatSize(string format) =>
        Array.IndexOf(BoardFormats, format.Replace(" ", "").Replace("-", "").ToLowerInvariant());

    private static Result BoardSize(string? board, string[]? supported)
    {
        if (board == null) return Unknown("The motherboard's size isn't recorded.");
        if (supported == null || supported.Length == 0) return Unknown("The motherboard sizes this case takes aren't recorded.");
        CheckFact[] facts = [new("Motherboard", board), new("Case supports", string.Join(", ", supported))];
        if (supported.Any(format => Same(format, board)))
            return new(Compatible, $"The case takes {board} motherboards.", Facts: facts);
        var size = FormatSize(board);
        var largest = supported.OrderByDescending(FormatSize).First();
        if (size < 0 || FormatSize(largest) < 0)
            return new(Warning, $"{board} isn't among the motherboard sizes this case lists.", Facts: facts);
        return size > FormatSize(largest)
            ? new(Incompatible, $"{board} motherboards are too large for this case, which takes up to {largest}.", Facts: facts)
            : new(Warning, $"The case doesn't list {board}, though it takes larger {largest} boards. Check its mounting points.", Facts: facts);
    }

    private static Result Clearance(int? size, decimal? limit, string? note, ClearanceNotes.Subject subject,
        string part, string sizeLabel, string dimension, string unknown)
    {
        if (size is not { } value || limit is not { } maximum) return Unknown(unknown);
        var measure = new CheckMeasure(sizeLabel, value, "Case clearance", maximum, "mm");
        var reading = ClearanceNotes.Read(note, subject, maximum);
        var caseNote = reading.Text == null ? null : $"Case note: {reading.Text}.";
        if (value > maximum)
        {
            var over = Num(value - maximum);
            return reading.UpTo >= value
                ? new(Warning, $"The {part} is {over} mm too {dimension} for the {Num(maximum)} mm clearance as listed. " +
                    $"The case allows up to {Num(reading.UpTo.Value)} mm in another layout.", caseNote, measure)
                : new(Incompatible, $"The {part} is {Num(value)} mm {dimension}, {over} mm more than the case's {Num(maximum)} mm clearance.",
                    caseNote, measure);
        }
        var spare = $"{Num(maximum - value)} mm to spare";
        return reading.Kind switch
        {
            ClearanceNotes.Kind.RequiresChange => new(Warning,
                $"The {part} fits the {Num(maximum)} mm clearance, but that figure depends on the case layout.", caseNote, measure),
            ClearanceNotes.Kind.Restriction => new(Warning,
                $"The {part} is short enough, but the case lists a further restriction.", caseNote, measure),
            _ => new(Compatible, $"{Num(value)} mm {part} in {Num(maximum)} mm of clearance, {spare}.", caseNote, measure)
        };
    }

    private static Result Listed(string? value, string[]? options, Func<string, string> listed, Func<string, string> unlisted,
        string unknown, string valueLabel, string optionsLabel)
    {
        if (value == null || options == null) return Unknown(unknown);
        CheckFact[] facts = [new(valueLabel, value), new(optionsLabel, string.Join(", ", options))];
        return options.Any(option => Same(option, value))
            ? new(Compatible, listed(value), Facts: facts)
            : new(Warning, unlisted(value), Facts: facts);
    }

    private static Result Radiator(CoolingSpecifications? cooler, CaseSpecifications? chassis)
    {
        if (cooler?.RadiatorSizeMm is not { } size)
            return cooler?.HeightMm != null
                ? new(NotApplicable, "Air coolers don't need a radiator mount.")
                : Unknown("Whether this cooler has a radiator isn't recorded.");
        var mounts = new (string Name, int? Max)[] { ("front", chassis?.MaxFrontRadiatorMm), ("top", chassis?.MaxTopRadiatorMm) }
            .Where(mount => mount.Max != null).Select(mount => (mount.Name, Max: mount.Max!.Value)).ToArray();
        if (mounts.Length == 0) return Unknown("The radiator sizes this case takes aren't recorded.");
        CheckFact[] facts = [new("Radiator", $"{size} mm"), .. mounts.Select(m => new CheckFact($"Case {m.Name} mount", $"up to {m.Max} mm"))];
        const string notChecked = "Radiator thickness and the space left for the graphics card aren't checked.";
        // 120 mm and 140 mm fans use different hole spacing, so a 280 mm radiator needs a 140 mm-based mount.
        var fitting = mounts.Where(m => m.Max >= size && (m.Max == size || FanWidth(m.Max) == FanWidth(size))).ToArray();
        if (fitting.Length > 0)
            return new(Compatible, $"The case's {fitting[0].Name} mount takes radiators up to {fitting[0].Max} mm.", notChecked, Facts: facts);
        return mounts.Any(m => m.Max >= size)
            ? new(Warning, $"A {size} mm radiator is within the recorded mount length, but uses a different fan spacing. Check the mounting holes.",
                notChecked, Facts: facts)
            : new(Warning, $"A {size} mm radiator is larger than the mounts recorded for this case. Other mounts may exist.", Facts: facts);
    }

    private static int FanWidth(int radiator) => radiator % 140 == 0 ? 140 : 120;

    private static Result Connectors(GpuSpecifications? gpu, PowerSupplySpecifications? psu)
    {
        var eight = gpu?.RequiredEightPinCount;
        var sixteen = gpu?.RequiredSixteenPinCount;
        if (eight > psu?.PcieSixPlusTwoPinCount || sixteen > psu?.PcieSixteenPinCount)
            return new(Incompatible, "The power supply has too few of the PCIe power connectors this card needs.");
        if (eight == null || sixteen == null)
            return Unknown("The power connectors this graphics card needs aren't recorded.");
        if (eight > 0 && psu?.PcieSixPlusTwoPinCount == null || sixteen > 0 && psu?.PcieSixteenPinCount == null)
            return Unknown("The power supply's PCIe connectors aren't recorded.");
        return new(Compatible, "The power supply has the PCIe connectors this card needs.", "Cable ratings aren't checked.");
    }

    private static PowerSummary Estimate(CpuSpecifications? cpu, GpuSpecifications? gpu, PowerSupplySpecifications? psu,
        SelectedPart[] kits, SelectedPart[] fans, BuildTotals totals)
    {
        if (cpu?.ThermalDesignPowerWatts == null || gpu?.ReferenceBoardPowerWatts == null)
            return new(null, null, psu?.WattageWatts);
        const int boardAndCoolingWatts = 60;
        var modules = totals.MemoryModules ?? kits.Sum(k => (long)(k.Component.Memory?.ModuleCount ?? 1) * k.Quantity);
        var fanWatts = fans.Sum(f => (f.Component.Cooling?.FanPowerWatts ?? 3m) * FanCount(f));
        var estimate = (long)decimal.Ceiling((decimal)cpu.ThermalDesignPowerWatts.Value +
            gpu.ReferenceBoardPowerWatts.Value + boardAndCoolingWatts + 4 * modules + 8 * totals.DriveCount + fanWatts);
        var recommended = (long)decimal.Ceiling(estimate * 1.25m);
        return new(estimate, recommended, psu?.WattageWatts);
    }

    private static Result Capacity(PowerSummary power)
    {
        if (power.SelectedPsuWatts is not { } rating) return Unknown("The power supply's wattage isn't recorded.");
        if (power.EstimatedWatts is not { } estimate || power.RecommendedPsuWatts is not { } recommended)
            return Unknown("Power draw can't be estimated: the processor's or graphics card's power figure isn't recorded.");
        var measure = new CheckMeasure("Estimated draw", estimate, "Supply rating", rating, "W");
        CheckFact[] facts = [new("Recommended rating", $"{recommended} W")];
        const string estimated = "Draw is a planning estimate from rated figures; real peaks vary.";
        if (rating < estimate)
            return new(Warning, $"The estimated draw of {estimate} W is more than this supply's {rating} W rating.", estimated, measure, facts);
        return rating < recommended
            ? new(Warning, $"{rating} W covers the estimated {estimate} W, but leaves less than the recommended 25% reserve ({recommended} W).",
                estimated, measure, facts)
            : new(Compatible, $"{rating} W covers the estimated {estimate} W with more than 25% in reserve.", estimated, measure, facts);
    }
}
