using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using RigWorks.Infrastructure.Data;

namespace RigWorks.Infrastructure.Identity;

public static class RigWorksRoles
{
    public const string User = "User";
    public const string CatalogEditor = "CatalogEditor";
    public const string Admin = "Admin";

    // EF runs these initializers under its migration lock, even on a no-op database update.
    internal static void Initialize(RigWorksDbContext db)
    {
        AddMissing(db, db.Roles.Select(role => role.NormalizedName).ToList());
        db.SaveChanges();
    }

    internal static async Task InitializeAsync(RigWorksDbContext db, CancellationToken ct)
    {
        var existing = await db.Roles.Select(role => role.NormalizedName).ToListAsync(ct);
        AddMissing(db, existing);
        await db.SaveChangesAsync(ct);
    }

    private static void AddMissing(RigWorksDbContext db, List<string?> existing)
    {
        foreach (var name in new[] { User, CatalogEditor, Admin })
        {
            var normalized = name.ToUpperInvariant();
            if (!existing.Contains(normalized))
                db.Roles.Add(new IdentityRole(name) { NormalizedName = normalized });
        }
    }
}
