using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RigWorks.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class RealHardwareCatalog : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "FormFactor",
                table: "MotherboardSpecifications",
                type: "nvarchar(40)",
                maxLength: 40,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CasLatency",
                table: "MemorySpecifications",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "CaseSpecifications",
                columns: table => new
                {
                    ComponentId = table.Column<int>(type: "int", nullable: false),
                    CaseType = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: true),
                    MotherboardFormFactors = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    MaxGpuLengthMm = table.Column<decimal>(type: "decimal(7,2)", precision: 7, scale: 2, nullable: true),
                    MaxCpuCoolerHeightMm = table.Column<int>(type: "int", nullable: true),
                    MaxPsuLengthMm = table.Column<int>(type: "int", nullable: true),
                    MaxFrontRadiatorMm = table.Column<int>(type: "int", nullable: true),
                    MaxTopRadiatorMm = table.Column<int>(type: "int", nullable: true),
                    ClearanceNote = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CaseSpecifications", x => x.ComponentId);
                    table.ForeignKey(
                        name: "FK_CaseSpecifications_Components_ComponentId",
                        column: x => x.ComponentId,
                        principalTable: "Components",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "CatalogOrigins",
                columns: table => new
                {
                    ComponentId = table.Column<int>(type: "int", nullable: false),
                    ExternalId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false, collation: "Latin1_General_100_BIN2"),
                    ProductUrl = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    DatasetUrl = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    SpecificationSourceUrl = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    ReferencePriceSourceUrl = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    ReferencePriceDate = table.Column<DateOnly>(type: "date", nullable: true),
                    IsLocallyEdited = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CatalogOrigins", x => x.ComponentId);
                    table.ForeignKey(
                        name: "FK_CatalogOrigins_Components_ComponentId",
                        column: x => x.ComponentId,
                        principalTable: "Components",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "CoolingSpecifications",
                columns: table => new
                {
                    ComponentId = table.Column<int>(type: "int", nullable: false),
                    SupportedSockets = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    HeightMm = table.Column<int>(type: "int", nullable: true),
                    RadiatorSizeMm = table.Column<int>(type: "int", nullable: true),
                    MaxFanRpm = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CoolingSpecifications", x => x.ComponentId);
                    table.ForeignKey(
                        name: "FK_CoolingSpecifications_Components_ComponentId",
                        column: x => x.ComponentId,
                        principalTable: "Components",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "GpuSpecifications",
                columns: table => new
                {
                    ComponentId = table.Column<int>(type: "int", nullable: false),
                    Chipset = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    MemoryGB = table.Column<int>(type: "int", nullable: true),
                    LengthMm = table.Column<int>(type: "int", nullable: true),
                    ReferenceBoardPowerWatts = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GpuSpecifications", x => x.ComponentId);
                    table.ForeignKey(
                        name: "FK_GpuSpecifications_Components_ComponentId",
                        column: x => x.ComponentId,
                        principalTable: "Components",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "PowerSupplySpecifications",
                columns: table => new
                {
                    ComponentId = table.Column<int>(type: "int", nullable: false),
                    WattageWatts = table.Column<int>(type: "int", nullable: true),
                    FormFactor = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: true),
                    Efficiency = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: true),
                    Modularity = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: true),
                    PcieSixPlusTwoPinCount = table.Column<int>(type: "int", nullable: true),
                    PcieSixteenPinCount = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PowerSupplySpecifications", x => x.ComponentId);
                    table.ForeignKey(
                        name: "FK_PowerSupplySpecifications_Components_ComponentId",
                        column: x => x.ComponentId,
                        principalTable: "Components",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ProductImages",
                columns: table => new
                {
                    ComponentId = table.Column<int>(type: "int", nullable: false),
                    Path = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    SourceUrl = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    WidthPx = table.Column<int>(type: "int", nullable: false),
                    HeightPx = table.Column<int>(type: "int", nullable: false),
                    Bytes = table.Column<int>(type: "int", nullable: false),
                    Sha256 = table.Column<string>(type: "varchar(64)", unicode: false, maxLength: 64, nullable: false),
                    OriginalSha256 = table.Column<string>(type: "varchar(64)", unicode: false, maxLength: 64, nullable: false),
                    BackgroundThreshold = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProductImages", x => x.ComponentId);
                    table.ForeignKey(
                        name: "FK_ProductImages_Components_ComponentId",
                        column: x => x.ComponentId,
                        principalTable: "Components",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "StorageSpecifications",
                columns: table => new
                {
                    ComponentId = table.Column<int>(type: "int", nullable: false),
                    CapacityGB = table.Column<int>(type: "int", nullable: true),
                    Interface = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: true),
                    FormFactor = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: true),
                    DriveType = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: true),
                    SpindleRpm = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StorageSpecifications", x => x.ComponentId);
                    table.ForeignKey(
                        name: "FK_StorageSpecifications_Components_ComponentId",
                        column: x => x.ComponentId,
                        principalTable: "Components",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CatalogOrigins_ExternalId",
                table: "CatalogOrigins",
                column: "ExternalId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CaseSpecifications");

            migrationBuilder.DropTable(
                name: "CatalogOrigins");

            migrationBuilder.DropTable(
                name: "CoolingSpecifications");

            migrationBuilder.DropTable(
                name: "GpuSpecifications");

            migrationBuilder.DropTable(
                name: "PowerSupplySpecifications");

            migrationBuilder.DropTable(
                name: "ProductImages");

            migrationBuilder.DropTable(
                name: "StorageSpecifications");

            migrationBuilder.DropColumn(
                name: "FormFactor",
                table: "MotherboardSpecifications");

            migrationBuilder.DropColumn(
                name: "CasLatency",
                table: "MemorySpecifications");
        }
    }
}
