using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RigWorks.Domain.Entities;

namespace RigWorks.Infrastructure.Data;

public sealed class BuildSelectionConfiguration : IEntityTypeConfiguration<BuildSelection>
{
    public void Configure(EntityTypeBuilder<BuildSelection> builder)
    {
        builder.ToTable("BuildSelections", table =>
        {
            table.HasCheckConstraint("CK_BuildSelections_Quantity",
                "[Quantity] > 0 AND ([Quantity] = 1 OR [Category] IN ('Memory','Storage') OR [IsCaseFan] = 1)");
            table.HasCheckConstraint("CK_BuildSelections_Fan", "([IsCaseFan] = 0 AND [Category] <> 'CaseFan') OR ([IsCaseFan] = 1 AND [Category] = 'CaseFan')");
        });
        builder.HasKey(s => new { s.PcBuildId, s.ComponentId });
        builder.HasIndex(s => new { s.PcBuildId, s.Category }).IsUnique()
            .HasFilter("[Category] <> 'Memory' AND [Category] <> 'Storage' AND [IsCaseFan] = 0");
        builder.Property(s => s.Category).HasConversion<string>().HasMaxLength(32).IsUnicode(false);
        builder.HasOne<Component>().WithMany().HasForeignKey(s => s.ComponentId).OnDelete(DeleteBehavior.Restrict);
    }
}
