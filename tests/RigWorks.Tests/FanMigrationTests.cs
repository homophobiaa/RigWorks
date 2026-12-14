using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using RigWorks.Domain.Entities;
using RigWorks.Domain.Enums;
using RigWorks.Infrastructure.Data;

namespace RigWorks.Tests;

public sealed class FanMigrationTests(SqlApiFactory factory) : IClassFixture<SqlApiFactory>
{
    [SqlFact]
    public async Task Existing_cooling_selections_keep_ids_and_quantities()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<RigWorksDbContext>();
        await factory.CreateManagerAsync("migration@example.invalid", $"Aa1!{Guid.NewGuid():N}", "CatalogEditor");
        var cooler = await db.Components.FirstAsync(c => c.Category == ComponentCategory.CpuCooler);
        var fan = await db.Components.FirstAsync(c => c.Category == ComponentCategory.CaseFan);
        cooler.Cooling = new(null, null, null, null, CoolingKind.CpuCooler);
        fan.Cooling = new(null, null, null, null, CoolingKind.CaseFan);
        var build = new PcBuild
        {
            Name = "Migration", UserId = await db.Users.Select(u => u.Id).SingleAsync(),
            Selections =
            {
                new() { ComponentId = cooler.Id, Category = cooler.Category, Quantity = 1 },
                new() { ComponentId = fan.Id, Category = fan.Category, IsCaseFan = true, Quantity = 3 }
            }
        };
        db.PcBuilds.Add(build);
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();

        // Round-trip the isolated fixture database through the shared Cooling category.
        await db.Database.MigrateAsync("20261214180954_BuildSelections");
        await db.Database.MigrateAsync();
        var saved = await db.Set<BuildSelection>().Where(s => s.PcBuildId == build.Id).ToListAsync();
        Assert.Equal(2, saved.Count);
        Assert.Contains(saved, s => s.ComponentId == cooler.Id && s.Category == ComponentCategory.CpuCooler && s.Quantity == 1);
        Assert.Contains(saved, s => s.ComponentId == fan.Id && s.Category == ComponentCategory.CaseFan && s.Quantity == 3);
    }
}
