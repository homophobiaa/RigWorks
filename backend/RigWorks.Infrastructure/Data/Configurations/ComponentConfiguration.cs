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
            table.HasCheckConstraint("CK_Components_Category", "[Category] IN ('Cpu', 'Gpu', 'Motherboard', 'Memory', 'Storage', 'PowerSupply', 'Case', 'CpuCooler', 'CaseFan')");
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
        // The migration also uses this unique index for the slot/category foreign key.
        builder.HasIndex(c => new { c.Id, c.Category }).IsUnique();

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
            board.Property(x => x.FormFactor).HasMaxLength(40);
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

        builder.OwnsOne(c => c.Gpu, spec =>
        {
            spec.ToTable("GpuSpecifications");
            spec.Property(x => x.Chipset).HasMaxLength(100);
        });
        builder.OwnsOne(c => c.Storage, spec =>
        {
            spec.ToTable("StorageSpecifications");
            spec.Property(x => x.Interface).HasMaxLength(80);
            spec.Property(x => x.FormFactor).HasMaxLength(40);
            spec.Property(x => x.DriveType).HasMaxLength(40);
        });
        builder.OwnsOne(c => c.PowerSupply, spec =>
        {
            spec.ToTable("PowerSupplySpecifications");
            spec.Property(x => x.FormFactor).HasMaxLength(40);
            spec.Property(x => x.Modularity).HasMaxLength(40);
            spec.Property(x => x.Efficiency).HasMaxLength(40);
        });
        builder.OwnsOne(c => c.Case, spec =>
        {
            spec.ToTable("CaseSpecifications");
            spec.Property(x => x.CaseType).HasMaxLength(60);
            spec.Property(x => x.MaxGpuLengthMm).HasPrecision(7, 2);
            spec.Property(x => x.ClearanceNote).HasMaxLength(500);
        });
        builder.OwnsOne(c => c.Cooling, spec =>
        {
            spec.ToTable("CoolingSpecifications");
            spec.Property(x => x.Kind).HasConversion<string>().HasMaxLength(16);
            spec.Property(x => x.ThicknessMm).HasPrecision(10, 3);
            spec.Property(x => x.AirflowCfm).HasPrecision(10, 3);
            spec.Property(x => x.StaticPressureMmH2O).HasPrecision(10, 3);
            spec.Property(x => x.NoiseDbA).HasPrecision(10, 3);
            spec.Property(x => x.NoiseSone).HasPrecision(10, 3);
            spec.Property(x => x.Connector).HasMaxLength(40);
            spec.Property(x => x.Lighting).HasMaxLength(40);
            spec.Property(x => x.FanPowerWatts).HasPrecision(8, 2);
        });
        builder.OwnsOne(c => c.Image, image =>
        {
            image.ToTable("ProductImages");
            image.Property(x => x.Path).HasMaxLength(160);
            image.Property(x => x.Sha256).HasMaxLength(64).IsUnicode(false);
            image.Property(x => x.OriginalSha256).HasMaxLength(64).IsUnicode(false);
        });
        builder.OwnsOne(c => c.Origin, origin =>
        {
            origin.ToTable("CatalogOrigins");
            origin.Property(x => x.ExternalId).HasMaxLength(100).UseCollation("Latin1_General_100_BIN2");
            origin.HasIndex(x => x.ExternalId).IsUnique();
        });
    }
}
