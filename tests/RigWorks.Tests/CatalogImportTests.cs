using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using RigWorks.Application.Catalog;
using RigWorks.Application.Builds;
using RigWorks.Domain.Entities;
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
        Assert.Equal(44, first.RemovedSamples);
        Assert.True(first.Added > 0);
        Assert.Equal(new ImportResult(0, 0, first.Added, 0, 0), await Import());
        Assert.Equal(first.Added + 1, await db.Components.CountAsync());
        Assert.Equal(1m, (await db.Components.SingleAsync(c => c.Id == fixture.Id)).Price);
        Assert.Equal(9, await db.Components.Where(c => c.Origin != null)
            .Select(c => c.Category).Distinct().CountAsync());

        await VerifyRealBuilds(db);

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

    private async Task VerifyRealBuilds(RigWorksDbContext db)
    {
        var store = new BuildStore(db);
        var parts = await store.ResolveAsync(await db.Components.Where(c => c.Origin != null)
            .Select(c => c.Id).ToArrayAsync(), default);
        SelectedPart Pick(string name, int count = 1) => new(parts.Single(p => p.Name == name), count);
        var cpu = Pick("Ryzen 7 9800X3D");
        var board = Pick("MAG B850 TOMAHAWK MAX WIFI");
        var kit = Pick("Vengeance 32 GB DDR5-6000 CL36 (2 x 16GB)");
        var cooler = Pick("NH-L9A-AM5");
        var fan = Pick("NF-A12x25 PWM", 3);
        SelectedPart[] configuration =
        [
            cpu, board, kit, cooler, Pick("XR"), Pick("SF1000 (2024)"),
            Pick("WINDFORCE OC SFF GeForce RTX 5070 12 GB"), Pick("Barracuda Compute 2 TB", 2)
        ];
        var complete = BuildEvaluator.Evaluate(configuration, null);
        Assert.True(complete.IsComplete);
        Assert.DoesNotContain(complete.Checks, c => c.Status == CheckStatus.Incompatible);
        Assert.Contains(complete.Checks, c => c.RuleId == "cpu.socket" && c.Status == CheckStatus.Compatible);
        Assert.Equal(9, complete.Slots.Length);
        Assert.False(complete.Slots.Single(s => s.Category == ComponentCategory.CaseFan).IsFilled);
        var expanded = BuildEvaluator.Evaluate([.. configuration, fan, Pick("NF-A14 PWM")], null);
        Assert.Equal(4, expanded.Totals.CaseFans);
        Assert.Equal(complete.Power.EstimatedWatts + 7, expanded.Power.EstimatedWatts);
        Assert.Equal(complete.Price.IsComplete, expanded.Price.IsComplete);
        Assert.Equal(complete.Price.KnownTotal + fan.Component.Price * 3 + Pick("NF-A14 PWM").Component.Price, expanded.Price.KnownTotal);
        var draft = BuildEvaluator.Evaluate([cpu, Pick("PRIME B550M-A WIFI II"), kit, fan], null);
        Assert.False(draft.IsComplete);
        Assert.Equal(2, draft.Checks.Count(c => c.Status == CheckStatus.Incompatible));

        using var client = factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://localhost")
        });
        void SetToken(HttpResponseMessage response)
        {
            var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie"), c => c.StartsWith("XSRF-TOKEN="));
            client.DefaultRequestHeaders.Remove("X-XSRF-TOKEN");
            client.DefaultRequestHeaders.Add("X-XSRF-TOKEN", Uri.UnescapeDataString(cookie.Split(';')[0]["XSRF-TOKEN=".Length..]));
        }
        var credentials = new { email = "build-test@example.invalid", password = $"Aa1!{Guid.NewGuid():N}" };
        await factory.CreateManagerAsync(credentials.email, credentials.password, "CatalogEditor");
        SetToken(await client.GetAsync("/api/auth/csrf"));
        SetToken(await client.PostAsJsonAsync("/api/auth/login", credentials));
        static object Request(params SelectedPart[] lines) => new
        {
            name = "Fan test",
            selections = lines.Select(p => new { category = p.Component.Category.ToString(), componentId = p.Component.Id, p.Quantity })
        };
        var fans = await client.GetFromJsonAsync<JsonElement>("/api/components?category=CaseFan&pageSize=100");
        Assert.Equal(32, fans.GetProperty("totalCount").GetInt32());
        var invalid = await client.PostAsJsonAsync("/api/builds/evaluate", Request(cooler, Pick("NH-P1")));
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        var created = await client.PostAsJsonAsync("/api/builds", Request(cooler, fan, Pick("P12 PWM PST 5-Pack", 2)));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var saved = await client.GetFromJsonAsync<JsonElement>(created.Headers.Location!);
        Assert.Equal(13, saved.GetProperty("evaluation").GetProperty("totals").GetProperty("caseFans").GetInt32());
        var url = $"/api/components/{fan.Component.Id}";
        Assert.Equal(HttpStatusCode.Conflict, (await client.DeleteAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await client.PutAsJsonAsync(url, new
        {
            fan.Component.Name, brandId = fan.Component.Brand.Id, category = "CpuCooler", cooling = new { kind = "CpuCooler" }
        })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync(created.Headers.Location!)).StatusCode);
    }
}
