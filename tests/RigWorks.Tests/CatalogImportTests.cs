using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using RigWorks.Application.Catalog;
using RigWorks.Domain.Enums;
using RigWorks.Infrastructure.Data;

namespace RigWorks.Tests;

public sealed class CatalogImportTests(SqlApiFactory factory) : IClassFixture<SqlApiFactory>
{
    [SqlFact]
    public async Task Import_preserves_edits_reuses_ids_and_removes_only_unchanged_fixtures()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<RigWorksDbContext>();
        var host = scope.ServiceProvider.GetRequiredService<IWebHostEnvironment>();
        var manifest = Path.Combine(host.ContentRootPath, "../../catalog/products.json");
        async Task<ImportResult> Import()
        {
            db.ChangeTracker.Clear();
            return await CatalogImport.RunAsync(db, manifest, host.WebRootPath, removeSamples: true);
        }

        var fixture = await db.Components.FirstAsync(c => c.Name == "Sample Cpu A");
        fixture.Price = 1;
        await db.SaveChangesAsync();
        var first = await Import();
        Assert.Equal(39, first.RemovedSamples);
        Assert.True(first.Added > 0);
        Assert.Equal(new ImportResult(0, 0, first.Added, 0, 0), await Import());
        Assert.Equal(first.Added + 1, await db.Components.CountAsync());
        Assert.Equal(1m, (await db.Components.SingleAsync(c => c.Id == fixture.Id)).Price);
        Assert.Equal(8, await db.Components.Where(c => c.Origin != null)
            .Select(c => c.Category).Distinct().CountAsync());

        var cpu = await db.Components.FirstAsync(c => c.Origin != null && c.Category == ComponentCategory.Cpu);
        var gpu = await db.Components.FirstAsync(c => c.Origin != null && c.Category == ComponentCategory.Gpu);
        var originalPrice = gpu.Price;
        gpu.Price = 0;
        await db.SaveChangesAsync();
        var catalog = new ComponentCatalog(db);
        var edited = await catalog.ReplaceAsync(cpu.Id, new ComponentInput
        {
            Name = "Manual revision", Category = cpu.Category, BrandId = cpu.BrandId, Price = 25
        }, default);
        Assert.True(edited!.Origin!.IsLocallyEdited);
        Assert.Null(edited.Origin.ReferencePriceDate);
        Assert.Null(edited.Image);
        Assert.Equal(new ImportResult(0, 1, first.Added - 2, 1, 0), await Import());
        Assert.Equal(25m, (await catalog.FindAsync(cpu.Id, default))!.Price);
        Assert.Equal(originalPrice, (await catalog.FindAsync(gpu.Id, default))!.Price);
    }
}
