using Microsoft.EntityFrameworkCore;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;

namespace RigWorks.Infrastructure.Data;

public static class DevelopmentCatalog
{
    // Fictional teaching data. No product, socket or price is a manufacturer claim.
    public static async Task<int> SeedAsync(RigWorksDbContext db, CancellationToken ct = default)
    {
        string[] names = ["Sample Brand Alpha", "Sample Brand Beta", "Sample Brand Gamma"];
        var brands = await db.Brands.Where(b => names.Contains(b.Name))
            .ToDictionaryAsync(b => b.Name, StringComparer.OrdinalIgnoreCase, ct);
        foreach (var name in names)
            brands.TryAdd(name, new Brand { Name = name });

        var existing = await db.Components.Where(c => names.Contains(c.Brand.Name))
            .Select(c => new { Brand = c.Brand.Name, c.Name }).ToListAsync(ct);
        var added = 0;
        foreach (var category in Enum.GetValues<ComponentCategory>())
        {
            for (var index = 0; index < 5; index++)
            {
                var brand = brands[names[index % names.Length]];
                var name = $"Sample {category} {(char)('A' + index)}";
                if (existing.Any(x => x.Brand == brand.Name && x.Name == name)) continue;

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
                db.Components.Add(component);
                added++;
            }
        }
        await db.SaveChangesAsync(ct);
        return added;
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
