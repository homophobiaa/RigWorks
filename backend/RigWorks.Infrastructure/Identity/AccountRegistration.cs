using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using RigWorks.Infrastructure.Data;

namespace RigWorks.Infrastructure.Identity;

public sealed class AccountRegistration(RigWorksDbContext db, IServiceScopeFactory scopes)
{
    public async Task<IdentityResult> RegisterAsync(string email, string password, CancellationToken ct)
    {
        // Identity saves both operations individually. Retry the whole unit with a fresh tracker.
        var strategy = db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async token =>
        {
            await using var scope = scopes.CreateAsyncScope();
            var context = scope.ServiceProvider.GetRequiredService<RigWorksDbContext>();
            var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
            await using var transaction = await context.Database.BeginTransactionAsync(token);
            var user = new ApplicationUser { UserName = email, Email = email };

            IdentityResult created;
            try
            {
                created = await users.CreateAsync(user, password);
            }
            catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
            {
                // A concurrent request can win the normalized username index after validation.
                return IdentityResult.Failed(users.ErrorDescriber.DuplicateEmail(email));
            }

            if (!created.Succeeded) return created;
            var assigned = await users.AddToRoleAsync(user, RigWorksRoles.User);
            if (!assigned.Succeeded)
                throw new InvalidOperationException("Failed to assign the default account role.");

            await transaction.CommitAsync(token);
            return IdentityResult.Success;
        }, ct);
    }
}
