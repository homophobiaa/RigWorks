using System.ComponentModel.DataAnnotations;
using RigWorks.Application.Catalog;
using RigWorks.Domain.Enums;
using RigWorks.Domain.Entities;

namespace RigWorks.Application.Builds;

public sealed class SelectionInput
{
    public required ComponentCategory Category { get; init; }
    [Range(1, int.MaxValue)]
    public required int ComponentId { get; init; }
    [Range(1, 1000)]
    public int Quantity { get; init; } = 1;
}

public class ConfigurationInput : IValidatableObject
{
    public decimal? Budget { get; init; }
    [Required, MaxLength(256)]
    public required SelectionInput[] Selections { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (!CatalogFields.ValidPrice(Budget))
            yield return new(CatalogFields.PriceError, [nameof(Budget)]);
        if (Selections.Any(s => s is null || !Enum.IsDefined(s.Category)) ||
            Selections.DistinctBy(s => s.ComponentId).Count() != Selections.Length)
            yield return new("Use valid categories and one row per product. Set quantity for repeats.", [nameof(Selections)]);
    }
}

public sealed class BuildInput : ConfigurationInput
{
    [Required, MaxLength(100)]
    public required string Name { get; init; }
}

public enum CheckStatus { Compatible, Incompatible, Warning, InsufficientData, NotApplicable }

public sealed record CompatibilityCheck(string RuleId, ComponentCategory[] Categories, int[] ComponentIds, CheckStatus Status, string Message);
public sealed record PriceSummary(decimal KnownTotal, bool IsComplete, decimal? Budget, decimal? Remaining, bool? IsOverBudget);
public sealed record PowerSummary(long? EstimatedWatts, long? RecommendedPsuWatts, int? SelectedPsuWatts);
public sealed record SelectedPart(CatalogItem Component, int Quantity)
{
    public bool IsCaseFan => Component.Category == ComponentCategory.CaseFan;
    public bool AllowsMultiple => Component.Category is ComponentCategory.Memory or ComponentCategory.Storage || IsCaseFan;
}

public sealed record BuildSlot(ComponentCategory Category, SelectedPart[] Parts, bool IsFilled);
public sealed record BuildTotals(decimal? MemoryGiB, long? MemoryModules, int DriveCount, long? StorageGB, int CaseFans);
public sealed record Evaluation(BuildSlot[] Slots, bool IsComplete, BuildTotals Totals, PriceSummary Price, PowerSummary Power,
    IReadOnlyList<CompatibilityCheck> Checks);
public sealed record SavedBuild(int Id, string Name, Evaluation Evaluation);
public sealed record BuildSummary(int Id, string Name, decimal? Budget, int SelectedCount);

public interface IBuildStore
{
    Task<List<CatalogItem>> ResolveAsync(int[] ids, CancellationToken ct);
    Task<List<BuildSummary>> ListAsync(string owner, CancellationToken ct);
    Task<SavedBuild?> GetAsync(string owner, int id, CancellationToken ct);
    Task<int?> SaveAsync(string owner, int? id, BuildInput input, SelectedPart[] parts, CancellationToken ct);
    Task<bool> DeleteAsync(string owner, int id, CancellationToken ct);
}
