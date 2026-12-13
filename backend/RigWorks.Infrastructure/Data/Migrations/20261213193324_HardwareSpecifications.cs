using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RigWorks.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class HardwareSpecifications : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CpuSpecifications",
                columns: table => new
                {
                    ComponentId = table.Column<int>(type: "int", nullable: false),
                    Socket = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: true),
                    CoreCount = table.Column<int>(type: "int", nullable: true),
                    ThermalDesignPowerWatts = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CpuSpecifications", x => x.ComponentId);
                    table.CheckConstraint("CK_Cpu_CoreCount", "[CoreCount] > 0");
                    table.CheckConstraint("CK_Cpu_ThermalDesignPowerWatts", "[ThermalDesignPowerWatts] > 0");
                    table.ForeignKey(
                        name: "FK_CpuSpecifications_Components_ComponentId",
                        column: x => x.ComponentId,
                        principalTable: "Components",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "MemorySpecifications",
                columns: table => new
                {
                    ComponentId = table.Column<int>(type: "int", nullable: false),
                    Generation = table.Column<string>(type: "varchar(16)", unicode: false, maxLength: 16, nullable: true),
                    ModuleCount = table.Column<int>(type: "int", nullable: true),
                    CapacityPerModuleGiB = table.Column<int>(type: "int", nullable: true),
                    SpeedMTs = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MemorySpecifications", x => x.ComponentId);
                    table.CheckConstraint("CK_Memory_CapacityPerModuleGiB", "[CapacityPerModuleGiB] > 0");
                    table.CheckConstraint("CK_Memory_Generation", "[Generation] IN ('Ddr3','Ddr4','Ddr5')");
                    table.CheckConstraint("CK_Memory_ModuleCount", "[ModuleCount] > 0");
                    table.CheckConstraint("CK_Memory_SpeedMTs", "[SpeedMTs] > 0");
                    table.ForeignKey(
                        name: "FK_MemorySpecifications_Components_ComponentId",
                        column: x => x.ComponentId,
                        principalTable: "Components",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "MotherboardSpecifications",
                columns: table => new
                {
                    ComponentId = table.Column<int>(type: "int", nullable: false),
                    Socket = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: true),
                    MemoryGeneration = table.Column<string>(type: "varchar(16)", unicode: false, maxLength: 16, nullable: true),
                    MemorySlots = table.Column<int>(type: "int", nullable: true),
                    MaxMemoryGiB = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MotherboardSpecifications", x => x.ComponentId);
                    table.CheckConstraint("CK_Board_MaxMemoryGiB", "[MaxMemoryGiB] > 0");
                    table.CheckConstraint("CK_Board_MemoryGeneration", "[MemoryGeneration] IN ('Ddr3','Ddr4','Ddr5')");
                    table.CheckConstraint("CK_Board_MemorySlots", "[MemorySlots] > 0");
                    table.ForeignKey(
                        name: "FK_MotherboardSpecifications_Components_ComponentId",
                        column: x => x.ComponentId,
                        principalTable: "Components",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CpuSpecifications");

            migrationBuilder.DropTable(
                name: "MemorySpecifications");

            migrationBuilder.DropTable(
                name: "MotherboardSpecifications");
        }
    }
}
