using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using RigWorks.Application.Catalog;
using RigWorks.Domain.Entities;

namespace RigWorks.Infrastructure.Data;

public sealed record ImportResult(int Added, int Updated, int Unchanged, int Protected, int RemovedSamples);

public static class CatalogImport
{
    private sealed class Product : CatalogFields
    {
        [Required, MaxLength(100)]
        public required string Brand { get; init; }
        public required CatalogOrigin Origin { get; init; }
        public ProductImage? Image { get; init; }

        public bool Matches(Component c) =>
            c.Name == Name && c.Brand.Name == Brand && c.Category == Category && c.Price == Price &&
            c.Origin == Origin && c.Image == Image && c.Cpu == Cpu && c.Memory == Memory &&
            SameBoard(c.Motherboard) && c.Gpu == Gpu && c.Storage == Storage && c.PowerSupply == PowerSupply &&
            // Records compare arrays by identity. Compare lists separately after a SQL round trip.
            (Case == null ? c.Case == null : c.Case != null &&
                Same(Case.MotherboardFormFactors, c.Case.MotherboardFormFactors) &&
                Same(Case.PowerSupplyFormFactors, c.Case.PowerSupplyFormFactors) &&
                Case with { MotherboardFormFactors = null, PowerSupplyFormFactors = null } ==
                    c.Case with { MotherboardFormFactors = null, PowerSupplyFormFactors = null }) &&
            (Cooling == null ? c.Cooling == null : c.Cooling != null &&
                Same(Cooling.SupportedSockets, c.Cooling.SupportedSockets) &&
                NormalizedCooling! with { SupportedSockets = c.Cooling.SupportedSockets } == c.Cooling);

        private bool SameBoard(MotherboardSpecifications? board) =>
            Motherboard == null ? board == null : board != null &&
            Same(Motherboard.StorageInterfaces, board.StorageInterfaces) &&
            Same(Motherboard.StorageFormFactors, board.StorageFormFactors) &&
            Motherboard with { StorageInterfaces = null, StorageFormFactors = null } ==
                board with { StorageInterfaces = null, StorageFormFactors = null };

        private static bool Same(string[]? left, string[]? right) =>
            left == null ? right == null : right != null && left.SequenceEqual(right);
    }

    private static readonly JsonSerializerOptions Options = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
        RespectNullableAnnotations = true,
        Converters = { new JsonStringEnumConverter(allowIntegerValues: false) }
    };

    public static async Task<ImportResult> RunAsync(RigWorksDbContext db, string manifest, string webRoot,
        bool removeSamples = false, CancellationToken ct = default)
    {
        await using var stream = File.OpenRead(manifest);
        var products = await JsonSerializer.DeserializeAsync<Product[]>(stream, Options, ct);
        if (products is not { Length: > 0 }) throw new InvalidDataException("Empty catalog.");

        var keys = new HashSet<string>(StringComparer.Ordinal);
        foreach (var product in products)
        {
            Validator.ValidateObject(product, new ValidationContext(product), true);
            var origin = product.Origin;
            if (string.IsNullOrWhiteSpace(origin.ExternalId) || origin.ExternalId.Length > 100 ||
                origin.ExternalId != origin.ExternalId.Trim() || !keys.Add(origin.ExternalId) ||
                origin.IsLocallyEdited || !Https(origin.ProductUrl) || !Https(origin.DatasetUrl) ||
                !Https(origin.SpecificationSourceUrl) || product.Brand != product.Brand.Trim() ||
                product.Price.HasValue != origin.ReferencePriceDate.HasValue ||
                product.Price.HasValue != (origin.ReferencePriceSourceUrl != null) ||
                product.Price.HasValue && !Https(origin.ReferencePriceSourceUrl))
                throw new InvalidDataException($"Invalid source or duplicate key for {product.Name}.");
            if (product.Image is { } image) await VerifyImageAsync(image, webRoot, ct);
        }

        var removed = removeSamples ? await DevelopmentCatalog.RemoveFixturesAsync(db, ct) : 0;
        var brands = await db.Brands
            .ToDictionaryAsync(b => b.Name, StringComparer.OrdinalIgnoreCase, ct);
        var current = await db.Components.Include(c => c.Brand).Where(c => c.Origin != null)
            .ToDictionaryAsync(c => c.Origin!.ExternalId, StringComparer.Ordinal, ct);
        int added = 0, updated = 0, unchanged = 0, protectedCount = 0;
        foreach (var product in products)
        {
            if (!current.TryGetValue(product.Origin.ExternalId, out var component))
            {
                component = new Component { Name = product.Name };
                db.Components.Add(component);
                added++;
            }
            else if (component.Origin!.IsLocallyEdited ||
                (component.Category != product.Category &&
                 await db.Set<BuildSelection>().AnyAsync(s => s.ComponentId == component.Id, ct)))
            {
                protectedCount++;
                continue;
            }
            else if (product.Matches(component))
            {
                unchanged++;
                continue;
            }
            else
            {
                updated++;
            }

            if (!brands.TryGetValue(product.Brand, out var brand))
            {
                brand = new Brand { Name = product.Brand };
                brands.Add(product.Brand, brand);
                db.Brands.Add(brand);
            }
            component.Brand = brand;
            product.ApplyFacts(component);
            component.Origin = product.Origin;
            component.Image = product.Image;
        }

        // One EF transaction covers both fixture removal and every insert/update.
        await db.SaveChangesAsync(ct);
        return new ImportResult(added, updated, unchanged, protectedCount, removed);
    }

    private static bool Https(string? value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps;

    private static async Task VerifyImageAsync(ProductImage image, string webRoot, CancellationToken ct)
    {
        static bool Digest(string value) => value.Length == 64 && value.All(char.IsAsciiHexDigitLower);

        if (!Digest(image.Sha256) || !Digest(image.OriginalSha256) || !Https(image.SourceUrl) ||
            image.WidthPx <= 0 || image.HeightPx <= 0 || image.Bytes <= 0 ||
            image.BackgroundThreshold is < 145 or > 255 || image.Path != $"/api/catalog-images/{image.Sha256}.webp")
            throw new InvalidDataException($"Invalid image metadata for {image.SourceUrl}.");

        await using var file = File.OpenRead(Path.Combine(webRoot, image.Path[1..]));
        if (file.Length != image.Bytes ||
            Convert.ToHexStringLower(await SHA256.HashDataAsync(file, ct)) != image.Sha256)
            throw new InvalidDataException($"Image mismatch at {image.Path}.");
    }
}
