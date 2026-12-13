using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RigWorks.Domain.Entities;

namespace RigWorks.Infrastructure.Data.Configurations;

public sealed class ComponentConfiguration : IEntityTypeConfiguration<Component>
{
    public void Configure(EntityTypeBuilder<Component> builder)
    {
        builder.ToTable("Components", table =>
        {
            table.HasCheckConstraint("CK_Components_Name_NotBlank", "LEN(LTRIM(RTRIM([Name]))) > 0");
            table.HasCheckConstraint("CK_Components_Price_NonNegative", "[Price] IS NULL OR [Price] >= 0");
            table.HasCheckConstraint("CK_Components_Category", "[Category] IN ('Cpu', 'Gpu', 'Motherboard', 'Memory', 'Storage', 'PowerSupply', 'Case', 'Cooling')");
        });
        builder.HasKey(component => component.Id);
        builder.Property(component => component.Id).UseIdentityColumn();
        builder.Property(component => component.Name).HasMaxLength(200).IsRequired();
        builder.Property(component => component.BrandId).IsRequired();
        builder.Property(component => component.Category)
            .HasConversion<string>().HasMaxLength(32).IsUnicode(false).IsRequired();
        builder.Property(component => component.Price).HasPrecision(18, 2);
        builder.HasOne(component => component.Brand)
            .WithMany(brand => brand.Components)
            .HasForeignKey(component => component.BrandId)
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(component => component.Category);

        builder.OwnsOne(component => component.Cpu, cpu =>
        {
            cpu.ToTable("CpuSpecifications", table =>
            {
                table.HasCheckConstraint("CK_Cpu_CoreCount", "[CoreCount] > 0");
                table.HasCheckConstraint("CK_Cpu_ThermalDesignPowerWatts", "[ThermalDesignPowerWatts] > 0");
            });
            cpu.Property(x => x.Socket).HasMaxLength(32);
        });
        builder.OwnsOne(component => component.Motherboard, board =>
        {
            board.ToTable("MotherboardSpecifications", table =>
            {
                table.HasCheckConstraint("CK_Board_MemorySlots", "[MemorySlots] > 0");
                table.HasCheckConstraint("CK_Board_MaxMemoryGiB", "[MaxMemoryGiB] > 0");
                table.HasCheckConstraint("CK_Board_MemoryGeneration", "[MemoryGeneration] IN ('Ddr3','Ddr4','Ddr5')");
            });
            board.Property(x => x.Socket).HasMaxLength(32);
            board.Property(x => x.MemoryGeneration).HasConversion<string>().HasMaxLength(16).IsUnicode(false);
        });
        builder.OwnsOne(component => component.Memory, memory =>
        {
            memory.ToTable("MemorySpecifications", table =>
            {
                table.HasCheckConstraint("CK_Memory_Generation", "[Generation] IN ('Ddr3','Ddr4','Ddr5')");
                table.HasCheckConstraint("CK_Memory_ModuleCount", "[ModuleCount] > 0");
                table.HasCheckConstraint("CK_Memory_CapacityPerModuleGiB", "[CapacityPerModuleGiB] > 0");
                table.HasCheckConstraint("CK_Memory_SpeedMTs", "[SpeedMTs] > 0");
            });
            memory.Property(x => x.Generation).HasConversion<string>().HasMaxLength(16).IsUnicode(false);
        });
    }
}
