using RigWorks.Domain.Enums;

namespace RigWorks.Domain.Entities;

// A null fact means unknown. Socket codes identify an interface, not a product.
public sealed record CpuSpecifications(string? Socket, int? CoreCount, int? ThermalDesignPowerWatts);

public sealed record MotherboardSpecifications(
    string? Socket, MemoryGeneration? MemoryGeneration, int? MemorySlots, int? MaxMemoryGiB,
    string? FormFactor = null);

public sealed record MemorySpecifications(
    MemoryGeneration? Generation, int? ModuleCount, int? CapacityPerModuleGiB, int? SpeedMTs, int? CasLatency = null);

// Reference power is for the GPU chipset. Partner-board limits can differ.
public sealed record GpuSpecifications(
    string? Chipset, int? MemoryGB, int? LengthMm, int? ReferenceBoardPowerWatts);

public sealed record StorageSpecifications(
    int? CapacityGB, string? Interface, string? FormFactor, string? DriveType, int? SpindleRpm);

public sealed record PowerSupplySpecifications(
    int? WattageWatts, string? FormFactor, string? Efficiency, string? Modularity,
    int? PcieSixPlusTwoPinCount, int? PcieSixteenPinCount);

public sealed record CaseSpecifications(
    string? CaseType, string[]? MotherboardFormFactors, decimal? MaxGpuLengthMm,
    int? MaxCpuCoolerHeightMm, int? MaxPsuLengthMm, int? MaxFrontRadiatorMm,
    int? MaxTopRadiatorMm, string? ClearanceNote);

public sealed record CoolingSpecifications(
    string[]? SupportedSockets, int? HeightMm, int? RadiatorSizeMm, int? MaxFanRpm);

public sealed record CatalogOrigin(
    string ExternalId, string ProductUrl, string DatasetUrl, string? SpecificationSourceUrl,
    string? ReferencePriceSourceUrl, DateOnly? ReferencePriceDate, bool IsLocallyEdited = false);

public sealed record ProductImage(
    string Path, string SourceUrl, int WidthPx, int HeightPx, int Bytes, string Sha256,
    string OriginalSha256, int BackgroundThreshold);
