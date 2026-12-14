using System.ComponentModel.DataAnnotations;
using RigWorks.Application.Builds;
using RigWorks.Domain.Enums;

namespace RigWorks.Application.Catalog;

public enum FitFilter
{
    /// <summary>Leave out products with a confirmed conflict. Unverified products stay.</summary>
    HideIncompatible,
    /// <summary>Show every product, conflicts included.</summary>
    All,
    /// <summary>Only products whose checks ran and passed, with or without a warning.</summary>
    VerifiedOnly
}

public sealed record NumberRange(decimal? Min, decimal? Max);

public sealed class BrowseQuery : IValidatableObject
{
    [MaxLength(200)]
    public string? Search { get; init; }
    public ComponentCategory? Category { get; init; }
    [MaxLength(64)]
    public int[]? BrandIds { get; init; }
    public decimal? MinPrice { get; init; }
    public decimal? MaxPrice { get; init; }
    /// <summary>Selected values per option filter, by filter key. Values of one filter are alternatives.</summary>
    public Dictionary<string, string[]>? Options { get; init; }
    /// <summary>Bounds per range filter, by filter key.</summary>
    public Dictionary<string, NumberRange>? Ranges { get; init; }
    /// <summary>"relevance", "name", "price" or one of the category's sort keys.</summary>
    [MaxLength(40)]
    public string Sort { get; init; } = "relevance";
    public bool Descending { get; init; }
    [Range(1, 1_000_000)]
    public int Page { get; init; } = 1;
    [Range(1, 100)]
    public int PageSize { get; init; } = 24;
    /// <summary>The configuration to judge each product against. Empty or absent: no fit is reported.</summary>
    [MaxLength(256)]
    public SelectionInput[]? Build { get; init; }
    public FitFilter Fit { get; init; } = FitFilter.HideIncompatible;
    /// <summary>Return exactly these products, in this order, ignoring every filter. Used to compare.</summary>
    [MaxLength(8)]
    public int[]? Ids { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (MinPrice > MaxPrice)
            yield return new("Maximum price must be at least the minimum price.", [nameof(MaxPrice)]);
        if (!CatalogFields.ValidPrice(MinPrice) || !CatalogFields.ValidPrice(MaxPrice))
            yield return new(CatalogFields.PriceError, [nameof(MinPrice), nameof(MaxPrice)]);
        if (Category.HasValue && !Enum.IsDefined(Category.Value))
            yield return new("Unknown category.", [nameof(Category)]);
        if (!Enum.IsDefined(Fit))
            yield return new("Unknown fit filter.", [nameof(Fit)]);
        if (Options?.Count > 32 || Options?.Values.Any(values => values is null || values.Length > 64) == true)
            yield return new("Too many filter values.", [nameof(Options)]);
        if (Ranges?.Count > 32 || Ranges?.Values.Any(range => range is null || range.Min > range.Max) == true)
            yield return new("Each range needs a minimum no greater than its maximum.", [nameof(Ranges)]);
        if (Build?.Any(s => s is null || !Enum.IsDefined(s.Category)) == true ||
            Build?.DistinctBy(s => s.ComponentId).Count() != Build?.Length)
            yield return new("Use valid categories and one row per product.", [nameof(Build)]);
    }
}

/// <param name="InBuild">Quantity of this product already in the submitted configuration.</param>
public sealed record BrowseItem(CatalogItem Component, CandidateFit? Fit, int InBuild);
public sealed record FacetOption(string Value, string Label, int Count);
/// <param name="Options">Choices with the number of results each would give, for an option filter.</param>
/// <param name="Min">Smallest recorded value among the products, for a range filter.</param>
/// <param name="Unknown">Products in the category with no recorded value.</param>
public sealed record Facet(string Key, string Label, FacetKind Kind, string? Unit, FacetOption[] Options,
    decimal? Min, decimal? Max, int Unknown);
public sealed record BrandCount(int Id, string Name, int Count);
public sealed record CategoryCount(ComponentCategory Category, int Count);
public sealed record SortOption(string Key, string Label, bool DescendingFirst);
/// <param name="Hidden">Products left out by the fit filter.</param>
/// <param name="ComparedWith">Categories of the configuration that the products were checked against.</param>
public sealed record FitOverview(int Passes, int Warning, int Incompatible, int Unverified, int NotChecked, int Hidden,
    ComponentCategory[] ComparedWith);
/// <param name="IsApproximate">No product matched every search word; these match most of them.</param>
/// <param name="Fit">Null when no configuration was submitted or nothing in it bears on this category.</param>
public sealed record BrowseResult(BrowseItem[] Items, int Page, int PageSize, int TotalCount, bool IsApproximate,
    Facet[] Facets, BrandCount[] Brands, CategoryCount[] Categories, SortOption[] Sorts,
    decimal? MinPrice, decimal? MaxPrice, FitOverview? Fit);

/// <summary>
/// Search, filters, fit and paging over a set of products held in memory. The catalog is a few
/// hundred products, so one pass over them is cheaper and far more capable than composing SQL:
/// typo-tolerant ranking and build-aware filtering both need every candidate anyway.
/// </summary>
public static class CatalogBrowser
{
    private sealed record Candidate(CatalogItem Item, CandidateFit? Fit, int InBuild, double Score);

    public static BrowseResult Browse(IReadOnlyList<CatalogItem> catalog, SelectedPart[] build, BrowseQuery query)
    {
        var inBuild = build.ToDictionary(part => part.Component.Id, part => part.Quantity);
        Candidate Judge(CatalogItem item, double score = 0) =>
            new(item, build.Length == 0 ? null : CandidateEvaluator.Fit(item, build), inBuild.GetValueOrDefault(item.Id), score);

        if (query.Ids is { Length: > 0 } ids)
        {
            var byId = catalog.ToDictionary(item => item.Id);
            var chosen = ids.Distinct().Where(byId.ContainsKey).Select(id => Judge(byId[id])).ToArray();
            return new(chosen.Select(ToItem).ToArray(), 1, Math.Max(chosen.Length, 1), chosen.Length, false,
                [], [], [], [], null, null, Overview(chosen, 0, build));
        }

        var pool = catalog.Where(item => query.Category == null || item.Category == query.Category).ToList();
        var (hits, approximate) = CatalogSearch.Rank(pool.Select(item => new CatalogSearch.Document(item)), query.Search);
        var judged = hits.Select(hit => Judge(hit.Item, hit.Score)).ToList();

        // Fit is decided for every match before paging, so the filter covers the whole result set.
        var checkedAny = judged.Any(c => c.Fit is { Status: not FitStatus.NotChecked });
        var visible = !checkedAny ? judged : judged.Where(c => query.Fit switch
        {
            FitFilter.All => true,
            FitFilter.VerifiedOnly => c.Fit!.Status is FitStatus.Passes or FitStatus.Warning,
            _ => c.Fit!.Status != FitStatus.Incompatible
        }).ToList();
        var overview = checkedAny ? Overview(judged, judged.Count - visible.Count, build) : null;

        var definitions = CatalogFacets.For(query.Category);
        var brandIds = query.BrandIds is { Length: > 0 } ? query.BrandIds.ToHashSet() : null;
        bool Brand(Candidate c) => brandIds == null || brandIds.Contains(c.Item.Brand.Id);
        bool Price(Candidate c) => (query.MinPrice == null || c.Item.Price >= query.MinPrice) &&
                                   (query.MaxPrice == null || c.Item.Price <= query.MaxPrice);
        bool Facet(Candidate c, FacetDefinition definition)
        {
            if (query.Options != null && query.Options.TryGetValue(definition.Key, out var wanted) && wanted.Length > 0 &&
                !definition.Values(c.Item).Any(value => wanted.Contains(value, StringComparer.OrdinalIgnoreCase))) return false;
            if (query.Ranges == null || !query.Ranges.TryGetValue(definition.Key, out var range) ||
                (range.Min == null && range.Max == null)) return true;
            return definition.Number(c.Item) is { } number && (range.Min == null || number >= range.Min) &&
                   (range.Max == null || number <= range.Max);
        }
        // Each filter's counts are taken with every other filter applied, so they show what choosing a value would give.
        IEnumerable<Candidate> Except(string? skip) => visible.Where(c =>
            (skip == "brand" || Brand(c)) && (skip == "price" || Price(c)) &&
            definitions.All(definition => definition.Key == skip || Facet(c, definition)));

        var matches = Except(null).ToList();
        var facets = definitions.Select(definition =>
        {
            var others = Except(definition.Key).ToList();
            var numbers = pool.Select(definition.Number).OfType<decimal>().ToArray();
            var options = definition.Kind != FacetKind.Options ? [] : pool
                .SelectMany(item => definition.Values(item)).Distinct(StringComparer.OrdinalIgnoreCase)
                .Select(value => new FacetOption(value, definition.Display(value),
                    others.Count(c => definition.Values(c.Item).Contains(value, StringComparer.OrdinalIgnoreCase))))
                .OrderBy(option => decimal.TryParse(option.Value, System.Globalization.NumberStyles.Number,
                    System.Globalization.CultureInfo.InvariantCulture, out var number) ? number : decimal.MaxValue)
                .ThenByDescending(option => option.Count).ThenBy(option => option.Label, StringComparer.OrdinalIgnoreCase)
                .ToArray();
            return new Facet(definition.Key, definition.Label, definition.Kind, definition.Unit, options,
                definition.Kind == FacetKind.Range && numbers.Length > 0 ? numbers.Min() : null,
                definition.Kind == FacetKind.Range && numbers.Length > 0 ? numbers.Max() : null,
                pool.Count(item => definition.Kind == FacetKind.Range
                    ? definition.Number(item) == null : !definition.Values(item).Any()));
        }).ToArray();
        var brandPool = Except("brand").ToList();
        var brands = pool.Select(item => item.Brand).Distinct()
            .Select(brand => new BrandCount(brand.Id, brand.Name, brandPool.Count(c => c.Item.Brand.Id == brand.Id)))
            .OrderBy(brand => brand.Name, StringComparer.OrdinalIgnoreCase).ToArray();
        var categories = query.Category != null ? [] : matches.GroupBy(c => c.Item.Category)
            .Select(group => new CategoryCount(group.Key, group.Count())).OrderBy(c => c.Category).ToArray();
        var prices = pool.Select(item => item.Price).OfType<decimal>().ToArray();

        var sorts = new List<SortOption> { new("relevance", "Best match", false), new("price", "Price", false), new("name", "Name", false) };
        sorts.AddRange(definitions.Where(d => d.SortLabel != null).Select(d => new SortOption(d.Key, d.SortLabel!, d.HigherFirst)));
        var page = Sort(matches, query, definitions).Skip((query.Page - 1) * query.PageSize).Take(query.PageSize);
        return new(page.Select(ToItem).ToArray(), query.Page, query.PageSize, matches.Count, approximate, facets, brands,
            categories, sorts.ToArray(), prices.Length > 0 ? prices.Min() : null, prices.Length > 0 ? prices.Max() : null, overview);
    }

    private static BrowseItem ToItem(Candidate candidate) => new(candidate.Item, candidate.Fit, candidate.InBuild);

    private static FitOverview? Overview(IReadOnlyCollection<Candidate> judged, int hidden, SelectedPart[] build)
    {
        if (!judged.Any(c => c.Fit is { Status: not FitStatus.NotChecked })) return null;
        int Count(FitStatus status) => judged.Count(c => c.Fit!.Status == status);
        // A selected part counts as compared-with only when it would sit beside the candidate: a part the
        // candidate replaces, or the candidate itself, is not something it was checked against.
        var compared = judged.SelectMany(c => c.Fit!.Checks.SelectMany(check => check.Categories)
                .Where(category => build.Any(part => part.Component.Category == category
                    && (category != c.Item.Category || (part.AllowsMultiple && part.Component.Id != c.Item.Id)))))
            .Distinct().Order().ToArray();
        return new(Count(FitStatus.Passes), Count(FitStatus.Warning), Count(FitStatus.Incompatible),
            Count(FitStatus.Unverified), Count(FitStatus.NotChecked), hidden, compared);
    }

    // Unknown values go last in either direction: a missing fact is not the smallest or the largest.
    private static IEnumerable<Candidate> Sort(List<Candidate> matches, BrowseQuery query, IReadOnlyList<FacetDefinition> definitions)
    {
        IOrderedEnumerable<Candidate> ByNumber(Func<Candidate, decimal?> number) => query.Descending
            ? matches.OrderBy(c => number(c) == null).ThenByDescending(number)
            : matches.OrderBy(c => number(c) == null).ThenBy(number);
        var sortable = definitions.FirstOrDefault(d => d.SortLabel != null && d.Key.Equals(query.Sort, StringComparison.OrdinalIgnoreCase));
        var ordered = query.Sort.ToLowerInvariant() switch
        {
            "price" => ByNumber(c => c.Item.Price),
            "name" => query.Descending
                ? matches.OrderByDescending(c => c.Item.Name, StringComparer.OrdinalIgnoreCase)
                : matches.OrderBy(c => c.Item.Name, StringComparer.OrdinalIgnoreCase),
            _ when sortable != null => ByNumber(c => sortable.Number(c.Item)),
            // Best match: search score first, then how well the product fits the build.
            _ => matches.OrderByDescending(c => Math.Round(c.Score, 3)).ThenBy(c => FitRank(c.Fit))
        };
        return ordered.ThenBy(c => c.Item.Name, StringComparer.OrdinalIgnoreCase).ThenBy(c => c.Item.Id);
    }

    private static int FitRank(CandidateFit? fit) => fit?.Status switch
    {
        FitStatus.Passes => fit.Unverified == 0 ? 0 : 1,
        FitStatus.Warning => 2,
        FitStatus.Unverified => 3,
        FitStatus.Incompatible => 4,
        _ => 1
    };
}
