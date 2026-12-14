using System.ComponentModel.DataAnnotations;
using RigWorks.Domain.Enums;

namespace RigWorks.Application.Catalog;

public enum ComponentSort { NameAsc, NameDesc, PriceAsc, PriceDesc }

public sealed class CatalogQuery : IValidatableObject
{
    [MaxLength(200)]
    public string? Search { get; init; }
    public ComponentCategory? Category { get; init; }
    [Range(1, int.MaxValue)]
    public int? BrandId { get; init; }
    public decimal? MinPrice { get; init; }
    public decimal? MaxPrice { get; init; }
    public ComponentSort Sort { get; init; } = ComponentSort.NameAsc;
    [Range(1, 1_000_000)]
    public int Page { get; init; } = 1;
    [Range(1, 100)]
    public int PageSize { get; init; } = 20;

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (MinPrice > MaxPrice)
            yield return new("Maximum price must be at least the minimum price.", [nameof(MaxPrice)]);
        if (!ComponentInput.ValidPrice(MinPrice) || !ComponentInput.ValidPrice(MaxPrice))
            yield return new(ComponentInput.PriceError, [nameof(MinPrice), nameof(MaxPrice)]);
        if (Category.HasValue && !Enum.IsDefined(Category.Value))
            yield return new("Unknown category.", [nameof(Category)]);
        if (!Enum.IsDefined(Sort))
            yield return new("Unknown sort order.", [nameof(Sort)]);
    }

    /// <summary>The same request for the browser, which the list endpoint shares with <c>browse</c>.</summary>
    public BrowseQuery ToBrowseQuery() => new()
    {
        Search = Search, Category = Category, BrandIds = BrandId is { } brand ? [brand] : null,
        MinPrice = MinPrice, MaxPrice = MaxPrice, Page = Page, PageSize = PageSize, Fit = FitFilter.All,
        Sort = Sort is ComponentSort.PriceAsc or ComponentSort.PriceDesc ? "price" : "name",
        Descending = Sort is ComponentSort.PriceDesc or ComponentSort.NameDesc
    };
}
