using System.Globalization;
using System.Text.RegularExpressions;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;
using static RigWorks.Domain.Enums.ComponentCategory;

namespace RigWorks.Application.Catalog;

public enum FacetKind { Options, Range }

/// <summary>
/// The specification filters each category offers. A definition reads one recorded fact
/// from a product: a set of values for an option filter, a number for a range filter.
/// A product with no recorded value never matches an active filter.
/// </summary>
public sealed partial class FacetDefinition
{
    public required string Key { get; init; }
    public required string Label { get; init; }
    public FacetKind Kind { get; init; }
    public string? Unit { get; init; }
    public Func<CatalogItem, IEnumerable<string>> Values { get; init; } = _ => [];
    public Func<CatalogItem, decimal?> Number { get; init; } = _ => null;
    /// <summary>How an option value is shown, when not as recorded.</summary>
    public Func<string, string> Display { get; init; } = value => value;
    /// <summary>Label when the facet is offered as a sort order; null when it is not.</summary>
    public string? SortLabel { get; init; }
    /// <summary>Whether a larger number is usually the better one, which sets the first sort direction.</summary>
    public bool HigherFirst { get; init; }
}

public static partial class CatalogFacets
{
    private static IEnumerable<string> One(object? value) =>
        value == null ? [] : [Convert.ToString(value, CultureInfo.InvariantCulture)!];

    private static FacetDefinition Options(string key, string label, Func<CatalogItem, object?> value,
        Func<string, string>? display = null) =>
        new() { Key = key, Label = label, Kind = FacetKind.Options, Values = item => One(value(item)), Display = display ?? (v => v) };

    private static FacetDefinition Many(string key, string label, Func<CatalogItem, string[]?> values) =>
        new() { Key = key, Label = label, Kind = FacetKind.Options, Values = item => values(item) ?? [] };

    // A whole-number fact offered as choices, and as a sort order when a label is given.
    private static FacetDefinition Steps(string key, string label, Func<CatalogItem, decimal?> number,
        Func<string, string> display, string? sortLabel = null, bool higherFirst = true) =>
        new()
        {
            Key = key, Label = label, Kind = FacetKind.Options, Number = number,
            Values = item => One(number(item)), Display = display, SortLabel = sortLabel, HigherFirst = higherFirst
        };

    private static FacetDefinition Range(string key, string label, string unit, Func<CatalogItem, decimal?> number,
        string? sortLabel = null, bool higherFirst = true) =>
        new() { Key = key, Label = label, Kind = FacetKind.Range, Unit = unit, Number = number, SortLabel = sortLabel, HigherFirst = higherFirst };

    private static string Capacity(string gigabytes)
    {
        var value = decimal.Parse(gigabytes, CultureInfo.InvariantCulture);
        return value >= 1000 ? $"{Math.Round(value / 1000, 1):0.#} TB" : $"{value:0} GB";
    }

    private static string Ddr(string generation) => generation.ToUpperInvariant();

    /// <summary>
    /// The chipset designation a motherboard's model name carries ("B550M K" is a B550 board).
    /// Read from the recorded name only; a name without one yields no chipset.
    /// </summary>
    public static string? BoardChipset(string name) =>
        Chipset().Match(name) is { Success: true } match ? match.Groups[1].Value.ToUpperInvariant() : null;

    [GeneratedRegex(@"(?<![A-Za-z0-9])([ABHQWXZ]\d{3}E?)(?![0-9])", RegexOptions.CultureInvariant)]
    private static partial Regex Chipset();

    private static readonly Dictionary<ComponentCategory, FacetDefinition[]> Definitions = new()
    {
        [Cpu] =
        [
            Options("socket", "Socket", i => i.Cpu?.Socket),
            Steps("cores", "Cores", i => i.Cpu?.CoreCount, v => $"{v} cores", "Core count"),
            Range("tdp", "Thermal design power", "W", i => i.Cpu?.ThermalDesignPowerWatts, "Thermal design power", false)
        ],
        [Gpu] =
        [
            Options("chipset", "Chipset", i => i.Gpu?.Chipset),
            Steps("vram", "Video memory", i => i.Gpu?.MemoryGB, v => $"{v} GB", "Video memory"),
            Range("length", "Card length", "mm", i => i.Gpu?.LengthMm, "Card length", false),
            Range("power", "Board power", "W", i => i.Gpu?.ReferenceBoardPowerWatts, "Board power", false)
        ],
        [Motherboard] =
        [
            Options("socket", "Socket", i => i.Motherboard?.Socket),
            Options("chipset", "Chipset", i => BoardChipset(i.Name)),
            Options("memoryType", "Memory type", i => i.Motherboard?.MemoryGeneration, Ddr),
            Options("formFactor", "Form factor", i => i.Motherboard?.FormFactor),
            Steps("memorySlots", "Memory slots", i => i.Motherboard?.MemorySlots, v => $"{v} slots"),
            Steps("maxMemory", "Maximum memory", i => i.Motherboard?.MaxMemoryGiB, v => $"{v} GiB", "Maximum memory")
        ],
        [Memory] =
        [
            Options("memoryType", "Memory type", i => i.Memory?.Generation, Ddr),
            Steps("capacity", "Kit capacity", i => i.Memory?.ModuleCount * i.Memory?.CapacityPerModuleGiB, v => $"{v} GB", "Capacity"),
            Steps("modules", "Modules", i => i.Memory?.ModuleCount, v => v == "1" ? "1 module" : $"{v} modules"),
            Steps("speed", "Speed", i => i.Memory?.SpeedMTs, v => $"{v} MT/s", "Speed"),
            Range("latency", "CAS latency", "CL", i => i.Memory?.CasLatency, "CAS latency", false)
        ],
        [Storage] =
        [
            Steps("capacity", "Capacity", i => i.Storage?.CapacityGB, Capacity, "Capacity"),
            Options("driveType", "Drive type", i => i.Storage?.DriveType),
            Options("interface", "Interface", i => i.Storage?.Interface),
            Options("formFactor", "Form factor", i => i.Storage?.FormFactor)
        ],
        [PowerSupply] =
        [
            Range("wattage", "Wattage", "W", i => i.PowerSupply?.WattageWatts, "Wattage"),
            Options("efficiency", "Efficiency", i => i.PowerSupply?.Efficiency),
            Options("formFactor", "Form factor", i => i.PowerSupply?.FormFactor),
            Options("modularity", "Modularity", i => i.PowerSupply?.Modularity,
                v => v.Equals("No", StringComparison.OrdinalIgnoreCase) ? "Not modular" : v)
        ],
        [Case] =
        [
            Many("boardSupport", "Motherboard support", i => i.Case?.MotherboardFormFactors),
            Options("caseType", "Case type", i => i.Case?.CaseType),
            Range("gpuClearance", "Graphics card clearance", "mm", i => i.Case?.MaxGpuLengthMm, "Graphics card clearance"),
            Range("coolerClearance", "Cooler clearance", "mm", i => i.Case?.MaxCpuCoolerHeightMm, "Cooler clearance")
        ],
        [CpuCooler] =
        [
            Options("coolerType", "Cooler type", i => i.Cooling?.RadiatorSizeMm != null ? "Liquid"
                : i.Cooling?.HeightMm != null ? "Air" : null),
            Many("socket", "Socket support", i => i.Cooling?.SupportedSockets),
            Steps("radiator", "Radiator size", i => i.Cooling?.RadiatorSizeMm, v => $"{v} mm", "Radiator size"),
            Range("height", "Height", "mm", i => i.Cooling?.HeightMm, "Height", false)
        ],
        [CaseFan] =
        [
            Steps("size", "Fan size", i => i.Cooling?.SizeMm, v => $"{v} mm", "Fan size"),
            Steps("pack", "Fans per pack", i => i.Cooling?.FansPerPack, v => v == "1" ? "Single fan" : $"{v}-pack"),
            Options("lighting", "Lighting", i => i.Cooling?.Lighting, v => v.Equals("None", StringComparison.OrdinalIgnoreCase) ? "No lighting" : v),
            Range("rpm", "Maximum speed", "RPM", i => i.Cooling?.MaxFanRpm, "Maximum speed"),
            Range("airflow", "Airflow", "CFM", i => i.Cooling?.AirflowCfm, "Airflow"),
            Range("noise", "Noise", "dBA", i => i.Cooling?.NoiseDbA, "Noise", false)
        ]
    };

    public static IReadOnlyList<FacetDefinition> For(ComponentCategory? category) =>
        category is { } known && Definitions.TryGetValue(known, out var definitions) ? definitions : [];
}
