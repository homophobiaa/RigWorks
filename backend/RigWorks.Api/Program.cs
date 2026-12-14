using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;
using Microsoft.OpenApi;
using RigWorks.Api;
using RigWorks.Infrastructure;
using RigWorks.Infrastructure.Data;
using RigWorks.Infrastructure.Identity;

var builder = WebApplication.CreateBuilder(args);

// MVC's antiforgery filter is registered by ViewFeatures. No views are served.
builder.Services.AddMvcCore().AddViews();
builder.Services.AddControllers(options =>
{
    options.Filters.Add<SelectionConflictFilter>();
    options.Filters.Add(new AutoValidateAntiforgeryTokenAttribute());
    // Run before MVC replaces the antiforgery result with a generic client error.
    options.Filters.Add<AntiforgeryProblemFilter>(int.MinValue);
    options.ModelMetadataDetailsProviders.Add(new SystemTextJsonValidationMetadataProvider());
}).AddJsonOptions(options => ConfigureJson(options.JsonSerializerOptions));
// The OpenAPI generator uses HTTP JSON options separately from MVC.
builder.Services.ConfigureHttpJsonOptions(options => ConfigureJson(options.SerializerOptions));
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi(options => options.AddOperationTransformer((operation, _, _) =>
{
    // MVC binds query keys case-insensitively. Publish the same casing as our JSON properties.
    foreach (var parameter in operation.Parameters?.OfType<OpenApiParameter>() ?? [])
    {
        if (parameter.In == ParameterLocation.Query && parameter.Name is { } name)
            parameter.Name = JsonNamingPolicy.CamelCase.ConvertName(name);
    }
    return Task.CompletedTask;
}));
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("ManageCatalog", policy => policy.RequireRole(RigWorksRoles.CatalogEditor, RigWorksRoles.Admin));
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "RigWorks.Auth";
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.SlidingExpiration = true;
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    };
});
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-XSRF-TOKEN";
    options.Cookie.Name = "RigWorks.Antiforgery";
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    options.Cookie.SameSite = SameSiteMode.Lax;
});

var app = builder.Build();

if (args.Contains("--import-catalog"))
{
    if (!app.Environment.IsDevelopment() || args.Contains("--seed-catalog"))
        throw new InvalidOperationException("Run the catalog import separately in Development.");

    await using var scope = app.Services.CreateAsyncScope();
    var result = await CatalogImport.RunAsync(scope.ServiceProvider.GetRequiredService<RigWorksDbContext>(),
        Path.Combine(app.Environment.ContentRootPath, "../../catalog/products.json"),
        app.Environment.WebRootPath, args.Contains("--remove-samples"));
    app.Logger.LogInformation("Catalog import {Result}", result);
    return;
}

if (args.Contains("--seed-catalog"))
{
    if (!app.Environment.IsDevelopment())
        throw new InvalidOperationException("The fictional catalog is for Development only.");

    await using var scope = app.Services.CreateAsyncScope();
    var count = await DevelopmentCatalog.SeedAsync(scope.ServiceProvider.GetRequiredService<RigWorksDbContext>());
    app.Logger.LogInformation("Added {Count} fictional components.", count);
    return;
}

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseHttpsRedirection();
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi("/api/openapi/{documentName}.json");
}

app.MapControllers();
app.Run();

static void ConfigureJson(JsonSerializerOptions options)
{
    options.NumberHandling = JsonNumberHandling.Strict;
    options.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false));
}

// Allows WebApplicationFactory to exercise the actual HTTP pipeline.
public partial class Program;
