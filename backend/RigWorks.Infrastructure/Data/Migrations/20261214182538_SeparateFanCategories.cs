using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RigWorks.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class SeparateFanCategories : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Components_Category",
                table: "Components");

            migrationBuilder.DropCheckConstraint(
                name: "CK_BuildSelections_Fan",
                table: "BuildSelections");

            migrationBuilder.AddColumn<decimal>(
                name: "AirflowCfm",
                table: "CoolingSpecifications",
                type: "decimal(10,3)",
                precision: 10,
                scale: 3,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Connector",
                table: "CoolingSpecifications",
                type: "nvarchar(40)",
                maxLength: 40,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "FansPerPack",
                table: "CoolingSpecifications",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Lighting",
                table: "CoolingSpecifications",
                type: "nvarchar(40)",
                maxLength: 40,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "NoiseDbA",
                table: "CoolingSpecifications",
                type: "decimal(10,3)",
                precision: 10,
                scale: 3,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "NoiseSone",
                table: "CoolingSpecifications",
                type: "decimal(10,3)",
                precision: 10,
                scale: 3,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SizeMm",
                table: "CoolingSpecifications",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "StaticPressureMmH2O",
                table: "CoolingSpecifications",
                type: "decimal(10,3)",
                precision: 10,
                scale: 3,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "ThicknessMm",
                table: "CoolingSpecifications",
                type: "decimal(10,3)",
                precision: 10,
                scale: 3,
                nullable: true);

            MoveCategories(migrationBuilder, """
                UPDATE c SET Category = CASE
                    WHEN spec.Kind = 'CaseFan' OR EXISTS (
                        SELECT 1 FROM BuildSelections s WHERE s.ComponentId = c.Id AND s.IsCaseFan = 1
                    ) THEN 'CaseFan' ELSE 'CpuCooler' END
                FROM Components AS c
                LEFT JOIN CoolingSpecifications AS spec ON spec.ComponentId = c.Id
                WHERE c.Category = 'Cooling';
                """);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Components_Category",
                table: "Components",
                sql: "[Category] IN ('Cpu', 'Gpu', 'Motherboard', 'Memory', 'Storage', 'PowerSupply', 'Case', 'CpuCooler', 'CaseFan')");

            migrationBuilder.AddCheckConstraint(
                name: "CK_BuildSelections_Fan",
                table: "BuildSelections",
                sql: "([IsCaseFan] = 0 AND [Category] <> 'CaseFan') OR ([IsCaseFan] = 1 AND [Category] = 'CaseFan')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Components_Category",
                table: "Components");

            migrationBuilder.DropCheckConstraint(
                name: "CK_BuildSelections_Fan",
                table: "BuildSelections");

            migrationBuilder.DropColumn(
                name: "AirflowCfm",
                table: "CoolingSpecifications");

            migrationBuilder.DropColumn(
                name: "Connector",
                table: "CoolingSpecifications");

            migrationBuilder.DropColumn(
                name: "FansPerPack",
                table: "CoolingSpecifications");

            migrationBuilder.DropColumn(
                name: "Lighting",
                table: "CoolingSpecifications");

            migrationBuilder.DropColumn(
                name: "NoiseDbA",
                table: "CoolingSpecifications");

            migrationBuilder.DropColumn(
                name: "NoiseSone",
                table: "CoolingSpecifications");

            migrationBuilder.DropColumn(
                name: "SizeMm",
                table: "CoolingSpecifications");

            migrationBuilder.DropColumn(
                name: "StaticPressureMmH2O",
                table: "CoolingSpecifications");

            migrationBuilder.DropColumn(
                name: "ThicknessMm",
                table: "CoolingSpecifications");

            MoveCategories(migrationBuilder,
                "UPDATE Components SET Category = 'Cooling' WHERE Category IN ('CpuCooler', 'CaseFan');");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Components_Category",
                table: "Components",
                sql: "[Category] IN ('Cpu', 'Gpu', 'Motherboard', 'Memory', 'Storage', 'PowerSupply', 'Case', 'Cooling')");

            migrationBuilder.AddCheckConstraint(
                name: "CK_BuildSelections_Fan",
                table: "BuildSelections",
                sql: "[IsCaseFan] = 0 OR [Category] = 'Cooling'");
        }

        // The composite FK is backed by an index outside the EF model. Move both
        // ends together inside the migration transaction before restoring it.
        private static void MoveCategories(MigrationBuilder migrationBuilder, string update)
        {
            migrationBuilder.DropForeignKey("FK_BuildSelections_Components_Slot", "BuildSelections");
            migrationBuilder.Sql(update);
            migrationBuilder.Sql("""
                UPDATE selection SET Category = component.Category
                FROM BuildSelections AS selection
                JOIN Components AS component ON component.Id = selection.ComponentId
                WHERE selection.Category <> component.Category;
                """);
            migrationBuilder.AddForeignKey(
                name: "FK_BuildSelections_Components_Slot",
                table: "BuildSelections",
                columns: new[] { "ComponentId", "Category" },
                principalTable: "Components",
                principalColumns: new[] { "Id", "Category" });
        }
    }
}
