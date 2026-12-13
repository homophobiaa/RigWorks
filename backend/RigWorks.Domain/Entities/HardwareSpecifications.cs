using RigWorks.Domain.Enums;

namespace RigWorks.Domain.Entities;

// A null fact means unknown. Socket codes identify an interface, not a product.
public sealed record CpuSpecifications(string? Socket, int? CoreCount, int? ThermalDesignPowerWatts);

public sealed record MotherboardSpecifications(
    string? Socket, MemoryGeneration? MemoryGeneration, int? MemorySlots, int? MaxMemoryGiB);

public sealed record MemorySpecifications(
    MemoryGeneration? Generation, int? ModuleCount, int? CapacityPerModuleGiB, int? SpeedMTs);
