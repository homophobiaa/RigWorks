using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RigWorks.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class BuildSelections : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "LengthMm",
                table: "PowerSupplySpecifications",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MaxStorageDrives",
                table: "MotherboardSpecifications",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "StorageFormFactors",
                table: "MotherboardSpecifications",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "StorageInterfaces",
                table: "MotherboardSpecifications",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RequiredEightPinCount",
                table: "GpuSpecifications",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RequiredSixteenPinCount",
                table: "GpuSpecifications",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "FanPowerWatts",
                table: "CoolingSpecifications",
                type: "decimal(8,2)",
                precision: 8,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Kind",
                table: "CoolingSpecifications",
                type: "nvarchar(16)",
                maxLength: 16,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PowerSupplyFormFactors",
                table: "CaseSpecifications",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "BuildSelections",
                columns: table => new
                {
                    PcBuildId = table.Column<int>(type: "int", nullable: false),
                    ComponentId = table.Column<int>(type: "int", nullable: false),
                    Category = table.Column<string>(type: "varchar(32)", unicode: false, maxLength: 32, nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    IsCaseFan = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BuildSelections", x => new { x.PcBuildId, x.ComponentId });
                    table.CheckConstraint("CK_BuildSelections_Fan", "[IsCaseFan] = 0 OR [Category] = 'Cooling'");
                    table.CheckConstraint("CK_BuildSelections_Quantity", "[Quantity] > 0 AND ([Quantity] = 1 OR [Category] IN ('Memory','Storage') OR [IsCaseFan] = 1)");
                    table.ForeignKey(
                        name: "FK_BuildSelections_Components_ComponentId",
                        column: x => x.ComponentId,
                        principalTable: "Components",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_BuildSelections_PcBuilds_PcBuildId",
                        column: x => x.PcBuildId,
                        principalTable: "PcBuilds",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Components_Id_Category",
                table: "Components",
                columns: new[] { "Id", "Category" },
                unique: true);

            // Use an index-backed FK so EF can still reclassify unused products.
            migrationBuilder.AddForeignKey(
                name: "FK_BuildSelections_Components_Slot",
                table: "BuildSelections",
                columns: new[] { "ComponentId", "Category" },
                principalTable: "Components",
                principalColumns: new[] { "Id", "Category" });

            migrationBuilder.CreateIndex(
                name: "IX_BuildSelections_ComponentId",
                table: "BuildSelections",
                column: "ComponentId");

            migrationBuilder.CreateIndex(
                name: "IX_BuildSelections_PcBuildId_Category",
                table: "BuildSelections",
                columns: new[] { "PcBuildId", "Category" },
                unique: true,
                filter: "[Category] <> 'Memory' AND [Category] <> 'Storage' AND [IsCaseFan] = 0");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BuildSelections");

            migrationBuilder.DropIndex(
                name: "IX_Components_Id_Category",
                table: "Components");

            migrationBuilder.DropColumn(
                name: "LengthMm",
                table: "PowerSupplySpecifications");

            migrationBuilder.DropColumn(
                name: "MaxStorageDrives",
                table: "MotherboardSpecifications");

            migrationBuilder.DropColumn(
                name: "StorageFormFactors",
                table: "MotherboardSpecifications");

            migrationBuilder.DropColumn(
                name: "StorageInterfaces",
                table: "MotherboardSpecifications");

            migrationBuilder.DropColumn(
                name: "RequiredEightPinCount",
                table: "GpuSpecifications");

            migrationBuilder.DropColumn(
                name: "RequiredSixteenPinCount",
                table: "GpuSpecifications");

            migrationBuilder.DropColumn(
                name: "FanPowerWatts",
                table: "CoolingSpecifications");

            migrationBuilder.DropColumn(
                name: "Kind",
                table: "CoolingSpecifications");

            migrationBuilder.DropColumn(
                name: "PowerSupplyFormFactors",
                table: "CaseSpecifications");
        }
    }
}
