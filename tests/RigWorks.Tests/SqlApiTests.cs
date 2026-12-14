using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using RigWorks.Infrastructure.Data;
using RigWorks.Infrastructure.Identity;

namespace RigWorks.Tests;

public sealed class SqlFactAttribute : FactAttribute
{
    public SqlFactAttribute()
    {
        if (Environment.GetEnvironmentVariable("RIGWORKS_SQL_TESTS") != "1")
            Skip = "Opt in with RIGWORKS_SQL_TESTS=1 on the local SQL Express development machine.";
    }
}

public sealed class SqlApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string database = $"RigWorksTests_{Guid.NewGuid():N}";
    private bool created;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:RigWorks"] = $@"Server=.\SQLEXPRESS;Database={database};Integrated Security=True;Encrypt=True;TrustServerCertificate=True",
                ["Logging:LogLevel:Default"] = "Warning"
            }));
    }

    private RigWorksDbContext TestDatabase(IServiceScope scope)
    {
        var db = scope.ServiceProvider.GetRequiredService<RigWorksDbContext>();
        var connection = db.Database.GetDbConnection();
        if (connection.Database != database || connection.DataSource != @".\SQLEXPRESS")
            throw new InvalidOperationException("Refusing to use a non-test database.");
        return db;
    }

    public async Task InitializeAsync()
    {
        if (Environment.GetEnvironmentVariable("RIGWORKS_SQL_TESTS") != "1") return;
        using var scope = Services.CreateScope();
        var db = TestDatabase(scope);
        await db.Database.MigrateAsync();
        created = true;
        await db.Database.MigrateAsync();
        Assert.Equal(3, await db.Roles.CountAsync());
        Assert.Equal(45, await DevelopmentCatalog.SeedAsync(db));
        Assert.Equal(0, await DevelopmentCatalog.SeedAsync(db));
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        if (created)
        {
            using var scope = Services.CreateScope();
            await TestDatabase(scope).Database.EnsureDeletedAsync();
        }
        await base.DisposeAsync();
    }

    public async Task CreateManagerAsync(string email, string password, string role)
    {
        using var scope = Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = new ApplicationUser { Email = email, UserName = email };
        Assert.True((await users.CreateAsync(user, password)).Succeeded);
        Assert.True((await users.AddToRoleAsync(user, role)).Succeeded);
    }
}

public sealed class SqlApiTests(SqlApiFactory factory) : IClassFixture<SqlApiFactory>
{
    private HttpClient Client() => factory.CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("https://localhost"),
        AllowAutoRedirect = false
    });

    private static string UseToken(HttpClient client, HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie"), c => c.StartsWith("XSRF-TOKEN="));
        var token = Uri.UnescapeDataString(cookie.Split(';')[0]["XSRF-TOKEN=".Length..]);
        SetToken(client, token);
        return token;
    }

    private static void SetToken(HttpClient client, string token)
    {
        client.DefaultRequestHeaders.Remove("X-XSRF-TOKEN");
        client.DefaultRequestHeaders.Add("X-XSRF-TOKEN", token);
    }

    private static string NewPassword() => $"Aa1!{Guid.NewGuid():N}";

    [SqlFact]
    public async Task Anonymous_evaluation_and_owner_only_draft_lifecycle()
    {
        using var owner = Client();
        using var other = Client();
        const string url = "/api/builds";
        var rows = (await owner.GetFromJsonAsync<JsonElement>("/api/components?pageSize=100"))
            .GetProperty("items").EnumerateArray().ToDictionary(x => x.GetProperty("name").GetString()!,
                x => x.GetProperty("id").GetInt32());
        object Line(string category, string letter, int quantity = 1) =>
            new { category, componentId = rows[$"Sample {category} {letter}"], quantity };
        var draft = new
        {
            name = "  Draft  ", budget = 220m,
            selections = new[] { Line("Cpu", "A"), Line("Motherboard", "B"), Line("Memory", "A", 2),
                Line("Memory", "B"), Line("Storage", "A", 3), Line("Storage", "B") }
        };
        Assert.Equal(HttpStatusCode.BadRequest, (await owner.PostAsJsonAsync(url + "/evaluate", draft)).StatusCode);
        UseToken(owner, await owner.GetAsync("/api/auth/csrf"));
        var evaluation = await owner.PostAsJsonAsync(url + "/evaluate", draft);
        Assert.Equal(HttpStatusCode.OK, evaluation.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await owner.PostAsJsonAsync(url, draft)).StatusCode);
        foreach (var selections in new object[][]
        {
            [Line("Cpu", "A", 2)], [Line("Cpu", "A"), Line("Cpu", "B")],
            [Line("Memory", "A"), Line("Memory", "A")], [Line("Storage", "A", 0)],
            [new { category = "Cpu", componentId = rows["Sample Memory A"] }],
            [new { category = "Cpu", componentId = int.MaxValue }], [null!]
        })
            Assert.Equal(HttpStatusCode.BadRequest,
                (await owner.PostAsJsonAsync(url + "/evaluate", new { selections })).StatusCode);

        foreach (var client in new[] { owner, other })
        {
            var credentials = new { email = $"{Guid.NewGuid():N}@example.invalid", password = NewPassword() };
            UseToken(client, await client.GetAsync("/api/auth/csrf"));
            Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/auth/register", credentials)).StatusCode);
            UseToken(client, await client.PostAsJsonAsync("/api/auth/login", credentials));
        }

        Assert.Empty(await owner.GetFromJsonAsync<JsonElement[]>(url) ?? throw new InvalidOperationException());
        var created = await owner.PostAsJsonAsync(url, draft);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var location = created.Headers.Location!;
        var saved = await owner.GetFromJsonAsync<JsonElement>(location);
        Assert.Equal("Draft", saved.GetProperty("name").GetString());
        var result = saved.GetProperty("evaluation");
        Assert.Contains(result.GetProperty("checks").EnumerateArray(),
            x => x.GetProperty("status").GetString() == "Incompatible");
        Assert.Equal(4, result.GetProperty("totals").GetProperty("driveCount").GetInt32());
        Assert.Equal(6, result.GetProperty("totals").GetProperty("memoryModules").GetInt32());
        Assert.Equal(9, (await owner.GetFromJsonAsync<JsonElement>(url))[0].GetProperty("selectedCount").GetInt32());
        Assert.Equal(0, (await other.GetFromJsonAsync<JsonElement>(url)).GetArrayLength());
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync(location)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.PutAsJsonAsync(location, draft)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.DeleteAsync(location)).StatusCode);
        var edit = new { name = "Next", selections = new[] { Line("Cpu", "B"), Line("Storage", "B", 2) } };
        Assert.Equal(HttpStatusCode.OK, (await owner.PutAsJsonAsync(location, edit)).StatusCode);
        Assert.Equal(3, (await owner.GetFromJsonAsync<JsonElement>(url))[0].GetProperty("selectedCount").GetInt32());
        Assert.Equal(HttpStatusCode.NoContent, (await owner.DeleteAsync(location)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await owner.GetAsync(location)).StatusCode);
    }

    [SqlFact]
    public async Task Registration_login_roles_and_token_rotation()
    {
        using var client = Client();
        var credentials = new { email = "sample-user@example.invalid", password = NewPassword(), role = "Admin" };
        var anonymous = UseToken(client, await client.GetAsync("/api/auth/csrf"));
        var badEmail = await client.PostAsJsonAsync("/api/auth/register", new { email = "invalid", credentials.password });
        Assert.Equal(HttpStatusCode.BadRequest, badEmail.StatusCode);
        var weak = await client.PostAsJsonAsync("/api/auth/register", new { credentials.email, password = "weak" });
        Assert.Equal(HttpStatusCode.BadRequest, weak.StatusCode);
        Assert.True((await weak.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors").TryGetProperty("password", out _));
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/auth/register", credentials)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await client.PostAsJsonAsync("/api/auth/register",
            new { email = credentials.email.ToUpperInvariant(), credentials.password })).StatusCode);

        var login = await client.PostAsJsonAsync("/api/auth/login", credentials);
        var signedIn = UseToken(client, login);
        var auth = Assert.Single(login.Headers.GetValues("Set-Cookie"), c => c.StartsWith("RigWorks.Auth="));
        Assert.True(auth.Contains("httponly", StringComparison.OrdinalIgnoreCase)
            && auth.Contains("secure", StringComparison.OrdinalIgnoreCase)
            && auth.Contains("samesite=lax", StringComparison.OrdinalIgnoreCase));
        var me = await client.GetFromJsonAsync<JsonElement>("/api/auth/me");
        Assert.Equal(credentials.email, me.GetProperty("userName").GetString());
        Assert.Equal("User", Assert.Single(me.GetProperty("roles").EnumerateArray()).GetString());
        Assert.Equal(HttpStatusCode.Forbidden, (await client.DeleteAsync("/api/components/1")).StatusCode);

        SetToken(client, anonymous);
        var rejected = await client.PostAsync("/api/auth/logout", null);
        Assert.Equal(HttpStatusCode.BadRequest, rejected.StatusCode);
        Assert.True((await rejected.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors").TryGetProperty("csrf", out _));
        SetToken(client, signedIn);
        var afterLogout = UseToken(client, await client.PostAsync("/api/auth/logout", null));
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);
        SetToken(client, signedIn);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/auth/login", credentials)).StatusCode);
        SetToken(client, afterLogout);
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/auth/login", credentials)).StatusCode);
    }

    [SqlFact]
    public async Task Repeated_failed_passwords_lock_the_account()
    {
        using var client = Client();
        UseToken(client, await client.GetAsync("/api/auth/csrf"));
        var credentials = new { email = "sample-locked@example.invalid", password = NewPassword() };
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/auth/register", credentials)).StatusCode);
        for (var i = 0; i < 5; i++)
        {
            var failure = await client.PostAsJsonAsync("/api/auth/login", new { credentials.email, password = NewPassword() });
            Assert.Equal(HttpStatusCode.Unauthorized, failure.StatusCode);
        }
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync("/api/auth/login", credentials)).StatusCode);
    }

    [SqlFact]
    public async Task Anonymous_catalog_filters_sort_and_paging()
    {
        using var client = Client();
        var categories = await client.GetFromJsonAsync<JsonElement>("/api/components/categories");
        Assert.Equal(9, categories.GetArrayLength());
        var brands = await client.GetFromJsonAsync<JsonElement>("/api/components/brands");
        Assert.Equal(3, brands.GetArrayLength());
        var brand = brands[0].GetProperty("id").GetInt32();
        var page = await client.GetFromJsonAsync<JsonElement>(
            $"/api/components?search=sample&category=Cpu&brandId={brand}&minPrice=0&maxPrice=200&sort=PriceDesc&pageSize=1&page=2");
        Assert.Equal(2, page.GetProperty("totalCount").GetInt32());
        var cpu = Assert.Single(page.GetProperty("items").EnumerateArray());
        Assert.Equal("Sample Cpu A", cpu.GetProperty("name").GetString());
        Assert.Equal("SAMPLE-A", cpu.GetProperty("cpu").GetProperty("socket").GetString());
        var memory = await client.GetFromJsonAsync<JsonElement>("/api/components?category=Memory&sort=PriceAsc");
        var items = memory.GetProperty("items");
        Assert.Equal(5, items.GetArrayLength());
        Assert.Equal("Ddr4", items[0].GetProperty("memory").GetProperty("generation").GetString());
        Assert.Equal(JsonValueKind.Null, items[4].GetProperty("price").ValueKind);
        var priced = await client.GetFromJsonAsync<JsonElement>("/api/components?minPrice=0&pageSize=100");
        Assert.Equal(36, priced.GetProperty("totalCount").GetInt32());
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/components?minPrice=10&maxPrice=3")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/components?pageSize=101")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/components/999999")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync("/api/components", new { })).StatusCode);
    }

    [SqlFact]
    public async Task Anonymous_browsing_searches_filters_and_judges_products_against_a_build()
    {
        using var client = Client();
        const string url = "/api/components/browse";
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(url, new { })).StatusCode);
        UseToken(client, await client.GetAsync("/api/auth/csrf"));
        async Task<JsonElement> Browse(object query)
        {
            var response = await client.PostAsJsonAsync(url, query);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            return await response.Content.ReadFromJsonAsync<JsonElement>();
        }
        string[] Names(JsonElement result) => result.GetProperty("items").EnumerateArray()
            .Select(x => x.GetProperty("component").GetProperty("name").GetString()!).ToArray();

        var typed = await Browse(new { search = "sampel cpu b" });
        Assert.Equal(["Sample Cpu B"], Names(typed));
        Assert.Equal("Cpu", Assert.Single(typed.GetProperty("categories").EnumerateArray()).GetProperty("category").GetString());

        var cpu = typed.GetProperty("items")[0].GetProperty("component").GetProperty("id").GetInt32();
        var build = new[] { new { category = "Cpu", componentId = cpu, quantity = 1 } };
        var boards = await Browse(new { category = "Motherboard", build, sort = "name" });
        // Socket SAMPLE-B fits one board; the board with no recorded socket stays, marked unverified.
        Assert.Equal(["Sample Motherboard B", "Sample Motherboard E"], Names(boards));
        Assert.Equal(3, boards.GetProperty("fit").GetProperty("hidden").GetInt32());
        Assert.Equal("Unverified", boards.GetProperty("items")[1].GetProperty("fit").GetProperty("status").GetString());
        var socket = Assert.Single(boards.GetProperty("facets").EnumerateArray(), f => f.GetProperty("key").GetString() == "socket");
        Assert.Equal(3, socket.GetProperty("options").GetArrayLength());
        Assert.Equal(3, boards.GetProperty("brands").GetArrayLength());

        var all = await Browse(new { category = "Motherboard", build, fit = "All", options = new { socket = new[] { "SAMPLE-A" } } });
        Assert.Equal(2, all.GetProperty("totalCount").GetInt32());
        Assert.All(all.GetProperty("items").EnumerateArray(),
            x => Assert.Equal("Incompatible", x.GetProperty("fit").GetProperty("status").GetString()));
        // A product that no longer exists is ignored rather than failing the page.
        var stale = await Browse(new { category = "Motherboard", build = new[] { new { category = "Cpu", componentId = int.MaxValue, quantity = 1 } } });
        Assert.Equal(5, stale.GetProperty("totalCount").GetInt32());
        Assert.Equal(JsonValueKind.Null, stale.GetProperty("fit").ValueKind);

        Assert.Equal(1, (await client.GetFromJsonAsync<JsonElement>("/api/components?search=cpu%20sampel%20b")).GetProperty("totalCount").GetInt32());
        foreach (var bad in new object[]
        {
            new { pageSize = 101 }, new { minPrice = 5, maxPrice = 1 }, new { fit = "Maybe" },
            new { ranges = new { tdp = new { min = 9, max = 1 } } }, new { build = new[] { build[0], build[0] } }
        })
            Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(url, bad)).StatusCode);
    }

    [SqlFact]
    public async Task Both_catalog_roles_can_manage_components_but_only_with_valid_requests()
    {
        foreach (var role in new[] { RigWorksRoles.CatalogEditor, RigWorksRoles.Admin })
        {
            using var client = Client();
            var credentials = new { email = $"sample-{role}@example.invalid", password = NewPassword() };
            await factory.CreateManagerAsync(credentials.email, credentials.password, role);
            UseToken(client, await client.GetAsync("/api/auth/csrf"));
            UseToken(client, await client.PostAsJsonAsync("/api/auth/login", credentials));
            var brandId = (await client.GetFromJsonAsync<JsonElement>("/api/components/brands"))[0].GetProperty("id").GetInt32();
            var item = new { name = "Sample insert", brandId, category = "Cpu", price = 0, cpu = new { socket = " sample-z " } };
            var invalid = await client.PostAsJsonAsync("/api/components", new { item.name, brandId, category = "Case", item.cpu });
            Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
            var missingBrand = await client.PostAsJsonAsync("/api/components", new { item.name, brandId = int.MaxValue, item.category });
            Assert.Equal(HttpStatusCode.BadRequest, missingBrand.StatusCode);
            var numeric = await client.PostAsJsonAsync("/api/components", new { item.name, brandId, category = 1 });
            Assert.Equal(HttpStatusCode.BadRequest, numeric.StatusCode);
            var created = await client.PostAsJsonAsync("/api/components", item);
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
            var url = created.Headers.Location!;
            var stored = await client.GetFromJsonAsync<JsonElement>(url);
            Assert.Equal("SAMPLE-Z", stored.GetProperty("cpu").GetProperty("socket").GetString());
            var edit = await client.PutAsJsonAsync(url, new { item.name, brandId, category = "Cpu", cpu = new { coreCount = 8 } });
            Assert.Equal(HttpStatusCode.OK, edit.StatusCode);
            Assert.Equal(8, (await edit.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("cpu").GetProperty("coreCount").GetInt32());
            var change = await client.PutAsJsonAsync(url, new { item.name, brandId, category = "Memory", memory = new { generation = "Ddr5" } });
            Assert.Equal(HttpStatusCode.OK, change.StatusCode);
            Assert.Equal(JsonValueKind.Null, (await change.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("cpu").ValueKind);
            Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync(url)).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(url)).StatusCode);
        }
    }
}
