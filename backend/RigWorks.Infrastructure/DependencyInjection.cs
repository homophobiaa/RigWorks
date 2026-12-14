using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using RigWorks.Application.Catalog;
using RigWorks.Infrastructure.Data;
using RigWorks.Infrastructure.Identity;

namespace RigWorks.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services, IConfiguration configuration)
    {
        // Defer resolution: builds, liveness and OpenAPI need no database credentials.
        services.AddDbContext<RigWorksDbContext>(options =>
        {
            var connectionString = configuration.GetConnectionString("RigWorks")
                ?? throw new InvalidOperationException(
                    "Set ConnectionStrings:RigWorks with .NET user-secrets. See docs/development.md.");
            options.UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure())
                .UseSeeding((context, _) => RigWorksRoles.Initialize((RigWorksDbContext)context))
                .UseAsyncSeeding((context, _, ct) => RigWorksRoles.InitializeAsync((RigWorksDbContext)context, ct));
        });

        services.AddScoped<RigWorks.Application.Builds.IBuildStore, BuildStore>();
        services.AddScoped<IComponentCatalog, ComponentCatalog>();
        services.AddScoped<AccountRegistration>();
        services.AddIdentity<ApplicationUser, IdentityRole>(options =>
        {
            options.User.RequireUniqueEmail = true;
            options.Password.RequiredLength = 8;
            options.Lockout.AllowedForNewUsers = true;
            options.Lockout.MaxFailedAccessAttempts = 5;
            options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
        })
            .AddEntityFrameworkStores<RigWorksDbContext>()
            .AddDefaultTokenProviders();

        return services;
    }
}
