using System.ComponentModel.DataAnnotations;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;

namespace RigWorks.Application.Catalog;

public sealed class ComponentInput : CatalogFields
{
    [Range(1, int.MaxValue)]
    public required int BrandId { get; init; }

    public void ApplyTo(Component component)
    {
        component.BrandId = BrandId;
        ApplyFacts(component);
    }
}

// Both the HTTP input and offline catalog pass through the same unit and category checks.
public abstract class CatalogFields : IValidatableObject
{
    [Required, MaxLength(200)]
    public required string Name { get; init; }
    public required ComponentCategory Category { get; init; }
    public decimal? Price { get; init; }
    public CpuSpecifications? Cpu { get; init; }
    public MotherboardSpecifications? Motherboard { get; init; }
    public MemorySpecifications? Memory { get; init; }

    public GpuSpecifications? Gpu { get; init; }
    public StorageSpecifications? Storage { get; init; }
    public PowerSupplySpecifications? PowerSupply { get; init; }
    public CaseSpecifications? Case { get; init; }
    public CoolingSpecifications? Cooling { get; init; }

    internal const string PriceError = "Use an EUR amount from 0 to 9999999999.99 with at most two decimal places.";

    internal static bool ValidPrice(decimal? value) =>
        value is null || (value is >= 0 and <= 9999999999.99m && decimal.Round(value.Value, 2) == value);

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (!Enum.IsDefined(Category))
            yield return new("Unknown category.", [nameof(Category)]);
        if (!ValidPrice(Price))
            yield return new(PriceError, [nameof(Price)]);
        if (Cpu != null && Category != ComponentCategory.Cpu)
            yield return new("CPU specifications require a CPU.", [nameof(Cpu)]);
        if (Motherboard != null && Category != ComponentCategory.Motherboard)
            yield return new("Motherboard specifications require a motherboard.", [nameof(Motherboard)]);
        if (Memory != null && Category != ComponentCategory.Memory)
            yield return new("Memory specifications require memory.", [nameof(Memory)]);

        if (Cpu?.CoreCount is <= 0 || Cpu?.ThermalDesignPowerWatts is <= 0)
            yield return new("Core count and thermal design power must be positive.", [nameof(Cpu)]);
        if (Motherboard?.MemorySlots is <= 0 || Motherboard?.MaxMemoryGiB is <= 0)
            yield return new("Slot count and maximum capacity must be positive.", [nameof(Motherboard)]);
        if (Memory?.ModuleCount is <= 0 || Memory?.CapacityPerModuleGiB is <= 0 || Memory?.SpeedMTs is <= 0)
            yield return new("Module count, module capacity and speed must be positive.", [nameof(Memory)]);

        if (Gpu != null && Category != ComponentCategory.Gpu ||
            Case != null && Category != ComponentCategory.Case ||
            Storage != null && Category != ComponentCategory.Storage ||
            Cooling != null && Category is not (ComponentCategory.CpuCooler or ComponentCategory.CaseFan) ||
            PowerSupply != null && Category != ComponentCategory.PowerSupply)
            yield return new("Specifications must match the component category.", [nameof(Category)]);

        if (Gpu?.RequiredEightPinCount is < 0 || Gpu?.RequiredSixteenPinCount is < 0 ||
            PowerSupply?.LengthMm is <= 0 || InvalidList(Case?.PowerSupplyFormFactors) ||
            InvalidList(Motherboard?.StorageInterfaces) || InvalidList(Motherboard?.StorageFormFactors))
            yield return new("Invalid connector counts, length or support list.", [nameof(Category)]);

        if (Gpu?.MemoryGB is <= 0 || Gpu?.LengthMm is <= 0 || Gpu?.ReferenceBoardPowerWatts is <= 0 ||
            InvalidText(Gpu?.Chipset, 100))
            yield return new("Invalid graphics card specifications.", [nameof(Gpu)]);
        if (Storage?.CapacityGB is <= 0 || Storage?.SpindleRpm is <= 0 ||
            InvalidText(Storage?.Interface, 80) || InvalidText(Storage?.DriveType) || InvalidText(Storage?.FormFactor))
            yield return new("Invalid storage specifications.", [nameof(Storage)]);
        if (PowerSupply?.WattageWatts is <= 0 || PowerSupply?.PcieSixteenPinCount is < 0 ||
            PowerSupply?.PcieSixPlusTwoPinCount is < 0 || InvalidText(PowerSupply?.FormFactor) ||
            InvalidText(PowerSupply?.Efficiency) || InvalidText(PowerSupply?.Modularity))
            yield return new("Invalid power supply specifications.", [nameof(PowerSupply)]);
        if (Case?.MaxGpuLengthMm is <= 0 or > 99999.99m ||
            Case?.MaxGpuLengthMm is decimal length && decimal.Round(length, 2) != length ||
            Case?.MaxCpuCoolerHeightMm is <= 0 || Case?.MaxPsuLengthMm is <= 0 ||
            Case?.MaxFrontRadiatorMm is <= 0 || Case?.MaxTopRadiatorMm is <= 0 ||
            InvalidList(Case?.MotherboardFormFactors) || InvalidText(Case?.CaseType, 60) ||
            InvalidText(Case?.ClearanceNote, 500))
            yield return new("Invalid case specifications.", [nameof(Case)]);
        if (Motherboard?.MaxStorageDrives is < 0 || Cooling?.FanPowerWatts is <= 0 or > 999999.99m ||
            Cooling?.FanPowerWatts is decimal watts && decimal.Round(watts, 2) != watts ||
            Cooling?.Kind != null && Cooling.Kind != ExpectedKind ||
            Category == ComponentCategory.CaseFan && (Cooling?.HeightMm != null ||
                Cooling?.SupportedSockets != null || Cooling?.RadiatorSizeMm != null))
            yield return new("Invalid drive limit, fan power or case fan specifications.", [nameof(Category)]);
        if (Cooling is { } spec && (spec.FansPerPack is <= 0 or > 1000 || spec.SizeMm is <= 0 ||
            InvalidMeasurement(spec.ThicknessMm) || InvalidMeasurement(spec.AirflowCfm) ||
            InvalidMeasurement(spec.StaticPressureMmH2O) || InvalidMeasurement(spec.NoiseDbA) ||
            InvalidMeasurement(spec.NoiseSone) || InvalidText(spec.Connector) || InvalidText(spec.Lighting) ||
            Category != ComponentCategory.CaseFan && (spec.FansPerPack != null || spec.SizeMm != null ||
                spec.ThicknessMm != null || spec.AirflowCfm != null || spec.StaticPressureMmH2O != null ||
                spec.NoiseDbA != null || spec.NoiseSone != null || spec.Connector != null || spec.Lighting != null)))
            yield return new("Invalid case fan specifications.", [nameof(Cooling)]);
        if (Cooling?.HeightMm is <= 0 || Cooling?.RadiatorSizeMm is <= 0 ||
            Cooling?.MaxFanRpm is <= 0 || InvalidList(Cooling?.SupportedSockets))
            yield return new("Invalid cooling specifications.", [nameof(Cooling)]);
        if (InvalidText(Motherboard?.FormFactor))
            yield return new("Invalid form factor.", [nameof(Motherboard)]);
        if (Memory?.CasLatency is <= 0)
            yield return new("CAS latency must be positive.", [nameof(Memory)]);

        var socket = Cpu?.Socket ?? Motherboard?.Socket;
        if (socket != null && (string.IsNullOrWhiteSpace(socket) || socket.Length > 32))
            yield return new("Use a socket code of 1–32 characters or null.", [Cpu != null ? nameof(Cpu) : nameof(Motherboard)]);
    }

    protected CoolingSpecifications? NormalizedCooling => Cooling is null ? null : Cooling with { Kind = ExpectedKind };

    private CoolingKind ExpectedKind => Category == ComponentCategory.CaseFan ? CoolingKind.CaseFan : CoolingKind.CpuCooler;

    private static bool InvalidMeasurement(decimal? value) =>
        value is decimal number && (number <= 0 || number > 9999999.999m || decimal.Round(number, 3) != number);

    private static bool InvalidText(string? value, int max = 40) =>
        value != null && (string.IsNullOrWhiteSpace(value) || value.Length > max);

    private static bool InvalidList(string[]? values) =>
        values != null && (values.Length is 0 or > 32 || values.Any(x => x == null || InvalidText(x)));

    public void ApplyFacts(Component component)
    {
        component.Name = Name.Trim();
        component.Gpu = Gpu;
        component.PowerSupply = PowerSupply;
        component.Storage = Storage;
        component.Case = Case;
        component.Cooling = NormalizedCooling;
        component.Category = Category;
        component.Price = Price;
        component.Cpu = Cpu is null ? null : Cpu with { Socket = Cpu.Socket?.Trim().ToUpperInvariant() };
        component.Motherboard = Motherboard is null ? null : Motherboard with
        {
            Socket = Motherboard.Socket?.Trim().ToUpperInvariant()
        };
        component.Memory = Memory;
    }
}
