using RigWorks.Application.Catalog;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;
using static RigWorks.Application.Builds.CheckStatus;
using static RigWorks.Domain.Enums.ComponentCategory;

namespace RigWorks.Application.Builds;

public static class BuildEvaluator
{
    public static Evaluation Evaluate(SelectedPart[] parts, decimal? budget)
    {
        var groups = parts.OrderBy(p => p.Component.Id).ToLookup(p => p.Component.Category);
        var slots = Enum.GetValues<ComponentCategory>().Select(category =>
        {
            var lines = groups[category].ToArray();
            var filled = category == Cooling
                ? lines.Any(p => p.Component.Cooling?.Kind == CoolingKind.CpuCooler)
                : lines.Length > 0;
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
        var cooler = groups[Cooling].SingleOrDefault(p => p.Component.Cooling?.Kind == CoolingKind.CpuCooler);
        var fans = groups[Cooling].Where(p => p.IsCaseFan).ToArray();
        var kits = groups[Memory].ToArray();
        var drives = groups[Storage].ToArray();
        long? modules = kits.All(k => k.Component.Memory?.ModuleCount != null)
            ? kits.Sum(k => (long)k.Component.Memory!.ModuleCount!.Value * k.Quantity) : null;
        decimal? capacity = modules.HasValue && kits.All(k => k.Component.Memory?.CapacityPerModuleGiB != null)
            ? kits.Sum(k => (decimal)k.Component.Memory!.ModuleCount!.Value * k.Component.Memory.CapacityPerModuleGiB!.Value * k.Quantity)
            : null;
        long? storage = drives.All(d => d.Component.Storage?.CapacityGB != null)
            ? drives.Sum(d => (long)d.Component.Storage!.CapacityGB!.Value * d.Quantity) : null;
        var totals = new BuildTotals(capacity, modules, drives.Sum(d => d.Quantity), storage, fans.Sum(f => f.Quantity));
        var power = Estimate(cpu, gpu, psu, kits, fans, totals);
        var checks = new List<CompatibilityCheck>();

        void Check(string id, Result result, params ComponentCategory[] categories)
        {
            var involved = categories.SelectMany(category => groups[category])
                .Where(p => p.Component.Category != Cooling || p == cooler).ToArray();
            if (categories.Any(c => !involved.Any(p => p.Component.Category == c)))
                result = new(NotApplicable, "Select all affected parts to run this check.");
            checks.Add(new(id, categories, involved.Select(p => p.Component.Id).ToArray(), result.Status, result.Message));
        }

        void BoardCheck(string id, ComponentCategory category, Func<CatalogItem, Result> evaluate)
        {
            if (!groups[category].Any() || !groups[Motherboard].Any())
            {
                Check(id, Unknown(id), category, Motherboard);
                return;
            }
            foreach (var line in groups[category])
            {
                var result = evaluate(line.Component);
                checks.Add(new(id, [category, Motherboard], [line.Component.Id, Single(Motherboard)!.Id],
                    result.Status, result.Message));
            }
        }

        Check("cpu.socket", Match(cpu?.Socket, board?.Socket, "CPU and board socket"), Cpu, Motherboard);
        BoardCheck("memory.generation", Memory, p => Match(p.Memory?.Generation?.ToString(),
            board?.MemoryGeneration?.ToString(), "Memory generation"));
        Check("memory.slots", Limit(modules, board?.MemorySlots, "Modules", "slots"), Memory, Motherboard);
        Check("memory.capacity", Limit(capacity, board?.MaxMemoryGiB, "Memory capacity", "GiB"), Memory, Motherboard);
        if (kits.Sum(k => k.Quantity) > 1)
        {
            var mixed = kits.Select(k => k.Component.Memory?.Generation).OfType<MemoryGeneration>().Distinct().Count() > 1;
            Check("memory.kits", mixed ? new(Incompatible, "Memory kits use different DDR generations.")
                : new(Warning, kits.Length > 1 ? "Mixed kits may need lower speeds or different timings."
                    : "Separate kits may require lower speeds even with matching model numbers."), Memory);
        }
        Check("board.formFactor", Support(board?.FormFactor, chassis?.MotherboardFormFactors,
            "Board format"), Motherboard, Case);
        Check("gpu.length", Clearance(gpu?.LengthMm, chassis?.MaxGpuLengthMm, "GPU length", chassis), Gpu, Case);
        Check("psu.formFactor", Support(psu?.FormFactor, chassis?.PowerSupplyFormFactors,
            "PSU format"), PowerSupply, Case);
        Check("psu.length", Clearance(psu?.LengthMm, chassis?.MaxPsuLengthMm, "PSU length", chassis), PowerSupply, Case);
        Check("cooler.socket", Support(cpu?.Socket, cooler?.Component.Cooling?.SupportedSockets, "Cooler socket"), Cooling, Cpu);
        Check("cooler.height", cooler?.Component.Cooling?.RadiatorSizeMm != null
            ? new(NotApplicable, "This cooler uses a radiator.")
            : Clearance(cooler?.Component.Cooling?.HeightMm, chassis?.MaxCpuCoolerHeightMm, "Cooler height", chassis), Cooling, Case);
        Check("cooler.radiator", Radiator(cooler?.Component.Cooling, chassis), Cooling, Case);
        foreach (var unknown in groups[Cooling].Where(p => p.Component.Cooling?.Kind == null))
            checks.Add(new("cooling.kind", [Cooling], [unknown.Component.Id], InsufficientData,
                "Cooling type unknown. CPU cooler requirements remain unverified."));
        BoardCheck("storage.interface", Storage, p => Support(p.Storage?.Interface, board?.StorageInterfaces, "Storage interface"));
        BoardCheck("storage.formFactor", Storage, p => Support(p.Storage?.FormFactor, board?.StorageFormFactors, "Drive format"));
        Check("storage.count", Limit(totals.DriveCount, board?.MaxStorageDrives, "Drive count", "drives"), Storage, Motherboard);
        Check("psu.connectors", Connectors(gpu, psu), PowerSupply, Gpu);
        Check("psu.capacity", Capacity(power), PowerSupply, Cpu, Gpu);
        return new(slots, slots.All(s => s.IsFilled), totals, price, power, checks);
    }

    private sealed record Result(CheckStatus Status, string Message);
    private static Result Unknown(string label) => new(InsufficientData, $"Missing specifications for {label}.");

    private static Result Match(string? first, string? second, string label)
    {
        if (first == null || second == null) return Unknown(label);
        return first.Equals(second, StringComparison.OrdinalIgnoreCase)
            ? new(Compatible, $"{label} matches ({first}).")
            : new(Incompatible, $"{label} mismatch ({first} versus {second}).");
    }

    private static Result Support(string? value, string[]? options, string label)
    {
        if (value == null || options == null) return Unknown(label);
        return options.Any(x => x.Trim().Equals(value.Trim(), StringComparison.OrdinalIgnoreCase))
            ? new(Compatible, $"{label} {value} is listed.")
            : new(Warning, $"{label} {value} is unlisted. Verify support because lists may be partial.");
    }

    private static Result Limit(decimal? needed, decimal? maximum, string label, string unit)
    {
        if (needed == null || maximum == null) return Unknown(label);
        return needed > maximum
            ? new(Incompatible, $"{label} exceeds the limit ({needed} > {maximum} {unit}).")
            : new(Compatible, $"{label} fits the limit ({needed} of {maximum} {unit}).");
    }

    private static Result Clearance(int? size, decimal? maximum, string label, CaseSpecifications? chassis)
    {
        var result = Limit(size, maximum, label, "mm");
        if (result.Status == InsufficientData || chassis?.ClearanceNote == null) return result;
        return new(Warning, $"{label} is {size} mm against a conditional {maximum} mm limit. {chassis.ClearanceNote}");
    }

    private static Result Radiator(CoolingSpecifications? cooler, CaseSpecifications? chassis)
    {
        if (cooler?.RadiatorSizeMm is not int size)
            return cooler?.HeightMm != null ? new(NotApplicable, "Air cooler height recorded.") : Unknown("radiator size");
        var front = chassis?.MaxFrontRadiatorMm;
        var top = chassis?.MaxTopRadiatorMm;
        if (front == null && top == null) return Unknown("radiator mounts");
        if (front == size || top == size)
            return new(Warning, $"A {size} mm mount is listed. Verify thickness and GPU clearance.");
        if (front >= size || top >= size)
            return new(Warning, "Within a recorded maximum. Verify the exact mounting pattern.");
        return new(Warning, "Exceeds all recorded radiator limits. Check for additional mounts.");
    }

    private static Result Connectors(GpuSpecifications? gpu, PowerSupplySpecifications? psu)
    {
        var eight = gpu?.RequiredEightPinCount;
        var sixteen = gpu?.RequiredSixteenPinCount;
        if (eight > psu?.PcieSixPlusTwoPinCount || sixteen > psu?.PcieSixteenPinCount)
            return new(Incompatible, "Too few native GPU power plugs of a required type.");
        if (eight == null || sixteen == null || eight > 0 && psu?.PcieSixPlusTwoPinCount == null ||
            sixteen > 0 && psu?.PcieSixteenPinCount == null) return Unknown("GPU power plugs");
        return new(Compatible, "Native plug counts meet the stated GPU requirements. Check cable ratings separately.");
    }

    private static PowerSummary Estimate(CpuSpecifications? cpu, GpuSpecifications? gpu, PowerSupplySpecifications? psu,
        SelectedPart[] kits, SelectedPart[] fans, BuildTotals totals)
    {
        if (cpu?.ThermalDesignPowerWatts == null || gpu?.ReferenceBoardPowerWatts == null)
            return new(null, null, psu?.WattageWatts);
        const int boardAndCoolingWatts = 60;
        var modules = totals.MemoryModules ?? kits.Sum(k => (long)(k.Component.Memory?.ModuleCount ?? 1) * k.Quantity);
        var fanWatts = fans.Sum(f => (f.Component.Cooling?.FanPowerWatts ?? 3m) * f.Quantity);
        var estimate = (long)decimal.Ceiling((decimal)cpu.ThermalDesignPowerWatts.Value +
            gpu.ReferenceBoardPowerWatts.Value + boardAndCoolingWatts + 4 * modules + 8 * totals.DriveCount + fanWatts);
        var recommended = (long)decimal.Ceiling(estimate * 1.25m);
        return new(estimate, recommended, psu?.WattageWatts);
    }

    private static Result Capacity(PowerSummary power)
    {
        if (power.SelectedPsuWatts == null || power.EstimatedWatts == null) return Unknown("power estimation");
        if (power.SelectedPsuWatts < power.EstimatedWatts)
            return new(Warning, "PSU rating is below estimated system demand.");
        return power.SelectedPsuWatts < power.RecommendedPsuWatts
            ? new(Warning, "PSU falls short of the recommended 25% margin.")
            : new(Compatible, "Rating meets the estimate with 25% headroom. Peak draw can vary.");
    }
}
