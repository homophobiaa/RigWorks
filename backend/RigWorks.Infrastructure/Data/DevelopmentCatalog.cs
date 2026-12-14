using Microsoft.EntityFrameworkCore;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;

namespace RigWorks.Infrastructure.Data;

public static class DevelopmentCatalog
{
    private static readonly string[] Names = ["Sample Brand Alpha", "Sample Brand Beta", "Sample Brand Gamma"];

    // Fictional teaching data. No product, socket or price is a manufacturer claim.
    public static async Task<int> SeedAsync(RigWorksDbContext db, CancellationToken ct = default)
    {
        var brands = await db.Brands.Where(b => Names.Contains(b.Name))
            .ToDictionaryAsync(b => b.Name, StringComparer.OrdinalIgnoreCase, ct);
        foreach (var name in Names)
            brands.TryAdd(name, new Brand { Name = name });

        var existing = await db.Components.Where(c => Names.Contains(c.Brand.Name))
            .Select(c => new { Brand = c.Brand.Name, c.Name }).ToListAsync(ct);
        var added = 0;
        foreach (var component in Fixtures(brands))
        {
            if (existing.Any(x => x.Brand == component.Brand.Name && x.Name == component.Name)) continue;
            db.Components.Add(component);
            added++;
        }
        await db.SaveChangesAsync(ct);
        return added;
    }

    internal static async Task<int> RemoveFixturesAsync(RigWorksDbContext db, CancellationToken ct)
    {
        var brands = await db.Brands.Where(b => Names.Contains(b.Name))
            .Include(b => b.Components).ToListAsync(ct);
        if (brands.Count == 0) return 0;

        // Fail closed if a subsequent migration introduces references such as build items.
        var dependencies = await db.Database.SqlQueryRaw<int>("""
            SELECT COUNT(*) AS [Value] FROM sys.foreign_keys
            WHERE (referenced_object_id = OBJECT_ID('dbo.Components')
                AND OBJECT_NAME(parent_object_id) NOT IN
                    ('CpuSpecifications', 'MemorySpecifications', 'MotherboardSpecifications',
                     'CaseSpecifications', 'GpuSpecifications', 'PowerSupplySpecifications',
                     'StorageSpecifications', 'CoolingSpecifications', 'ProductImages', 'CatalogOrigins', 'BuildSelections'))
                OR (referenced_object_id = OBJECT_ID('dbo.Brands')
                    AND parent_object_id <> OBJECT_ID('dbo.Components'))
            """).SingleAsync(ct);
        if (dependencies != 0)
            throw new InvalidOperationException("Check new catalog references before removing fixtures.");

        var selected = await db.Set<BuildSelection>().Select(s => s.ComponentId).ToHashSetAsync(ct);
        var originals = Fixtures(Names.ToDictionary(name => name, name => new Brand { Name = name }))
            .ToDictionary(c => (c.Brand.Name, c.Name));
        var removed = 0;
        foreach (var brand in brands)
        {
            var matches = brand.Components.Where(c =>
                !selected.Contains(c.Id) && originals.TryGetValue((brand.Name, c.Name), out var fixture) &&
                c.Price == fixture.Price && c.Category == fixture.Category &&
                c.Cpu == fixture.Cpu && c.Motherboard == fixture.Motherboard && c.Memory == fixture.Memory &&
                c.Cooling == null && c.Case == null && c.Gpu == null && c.Storage == null &&
                c.PowerSupply == null && c.Image == null && c.Origin == null).ToList();
            var removeBrand = matches.Count > 0 && matches.Count == brand.Components.Count;
            db.Components.RemoveRange(matches);
            if (removeBrand) db.Brands.Remove(brand);
            removed += matches.Count;
        }
        return removed;
    }

    private static IEnumerable<Component> Fixtures(Dictionary<string, Brand> brands)
    {
        foreach (var category in Enum.GetValues<ComponentCategory>())
        {
            for (var index = 0; index < 5; index++)
            {
                var brand = brands[Names[index % Names.Length]];
                var label = category == ComponentCategory.CpuCooler ? "Cooling" : category.ToString();
                var name = $"Sample {label} {(char)('A' + index)}";

                var component = new Component
                {
                    Name = name,
                    Brand = brand,
                    Category = category,
                    Price = index == 4 ? null : 30m + ((int)category * 10) + index * 35.50m
                };
                switch (category)
                {
                    case ComponentCategory.Cpu:
                        component.Cpu = Processors[index];
                        break;
                    case ComponentCategory.Motherboard:
                        component.Motherboard = Boards[index];
                        break;
                    case ComponentCategory.Memory:
                        component.Memory = Kits[index];
                        break;
                }
                yield return component;
            }
        }
    }

    private static readonly CpuSpecifications[] Processors =
    [
        new("SAMPLE-A", 4, 45),
        new("SAMPLE-B", 6, 65),
        new("SAMPLE-A", 8, 95),
        new("SAMPLE-C", 12, 125),
        new(null, 8, null)
    ];

    private static readonly MotherboardSpecifications[] Boards =
    [
        new("SAMPLE-A", MemoryGeneration.Ddr4, 2, 32),
        new("SAMPLE-B", MemoryGeneration.Ddr5, 4, 128),
        new("SAMPLE-A", MemoryGeneration.Ddr5, 2, 64),
        new("SAMPLE-C", MemoryGeneration.Ddr5, 4, null),
        new(null, null, null, null)
    ];

    private static readonly MemorySpecifications[] Kits =
    [
        new(MemoryGeneration.Ddr4, 2, 8, 3200),
        new(MemoryGeneration.Ddr5, 2, 16, 5200),
        new(MemoryGeneration.Ddr4, 4, 16, 3600),
        new(MemoryGeneration.Ddr5, 2, 32, 6000),
        new(null, 1, null, null)
    ];
}
