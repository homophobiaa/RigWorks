using System.ComponentModel.DataAnnotations;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;

namespace RigWorks.Application.Catalog;

public sealed class ComponentInput : IValidatableObject
{
    [Required, MaxLength(200)]
    public required string Name { get; init; }
    [Range(1, int.MaxValue)]
    public required int BrandId { get; init; }
    public required ComponentCategory Category { get; init; }
    public decimal? Price { get; init; }
    public CpuSpecifications? Cpu { get; init; }
    public MotherboardSpecifications? Motherboard { get; init; }
    public MemorySpecifications? Memory { get; init; }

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

        var socket = Cpu?.Socket ?? Motherboard?.Socket;
        if (socket != null && (string.IsNullOrWhiteSpace(socket) || socket.Length > 32))
            yield return new("Use a socket code of 1–32 characters or null.", [Cpu != null ? nameof(Cpu) : nameof(Motherboard)]);
    }

    public void ApplyTo(Component component)
    {
        component.Name = Name.Trim();
        component.BrandId = BrandId;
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
