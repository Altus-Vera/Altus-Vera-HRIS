using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AltuVera.HRIS.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class OrganizationModule : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_OrgUnits_Code",
                table: "OrgUnits");

            migrationBuilder.DropColumn(
                name: "Code",
                table: "OrgUnits");

            migrationBuilder.RenameColumn(
                name: "Description",
                table: "OrgUnits",
                newName: "Address");

            migrationBuilder.AddColumn<string>(
                name: "Abbreviation",
                table: "OrgUnits",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Email",
                table: "OrgUnits",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FaxNo",
                table: "OrgUnits",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "OrgUnits",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsCompany",
                table: "OrgUnits",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "LocationId",
                table: "OrgUnits",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "OrgUnitLevelId",
                table: "OrgUnits",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PhoneNo",
                table: "OrgUnits",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Countries",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedBy = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    UpdatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Countries", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "OrgUnitLevels",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    LevelId = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedBy = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    UpdatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrgUnitLevels", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Locations",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    CountryId = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedBy = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    UpdatedBy = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Locations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Locations_Countries_CountryId",
                        column: x => x.CountryId,
                        principalTable: "Countries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_OrgUnits_LocationId",
                table: "OrgUnits",
                column: "LocationId");

            migrationBuilder.CreateIndex(
                name: "IX_OrgUnits_OrgUnitLevelId",
                table: "OrgUnits",
                column: "OrgUnitLevelId");

            migrationBuilder.CreateIndex(
                name: "IX_Countries_Name",
                table: "Countries",
                column: "Name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Locations_CountryId",
                table: "Locations",
                column: "CountryId");

            migrationBuilder.CreateIndex(
                name: "IX_OrgUnitLevels_LevelId",
                table: "OrgUnitLevels",
                column: "LevelId",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_OrgUnits_Locations_LocationId",
                table: "OrgUnits",
                column: "LocationId",
                principalTable: "Locations",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_OrgUnits_OrgUnitLevels_OrgUnitLevelId",
                table: "OrgUnits",
                column: "OrgUnitLevelId",
                principalTable: "OrgUnitLevels",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_OrgUnits_Locations_LocationId",
                table: "OrgUnits");

            migrationBuilder.DropForeignKey(
                name: "FK_OrgUnits_OrgUnitLevels_OrgUnitLevelId",
                table: "OrgUnits");

            migrationBuilder.DropTable(
                name: "Locations");

            migrationBuilder.DropTable(
                name: "OrgUnitLevels");

            migrationBuilder.DropTable(
                name: "Countries");

            migrationBuilder.DropIndex(
                name: "IX_OrgUnits_LocationId",
                table: "OrgUnits");

            migrationBuilder.DropIndex(
                name: "IX_OrgUnits_OrgUnitLevelId",
                table: "OrgUnits");

            migrationBuilder.DropColumn(
                name: "Abbreviation",
                table: "OrgUnits");

            migrationBuilder.DropColumn(
                name: "Email",
                table: "OrgUnits");

            migrationBuilder.DropColumn(
                name: "FaxNo",
                table: "OrgUnits");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "OrgUnits");

            migrationBuilder.DropColumn(
                name: "IsCompany",
                table: "OrgUnits");

            migrationBuilder.DropColumn(
                name: "LocationId",
                table: "OrgUnits");

            migrationBuilder.DropColumn(
                name: "OrgUnitLevelId",
                table: "OrgUnits");

            migrationBuilder.DropColumn(
                name: "PhoneNo",
                table: "OrgUnits");

            migrationBuilder.RenameColumn(
                name: "Address",
                table: "OrgUnits",
                newName: "Description");

            migrationBuilder.AddColumn<string>(
                name: "Code",
                table: "OrgUnits",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateIndex(
                name: "IX_OrgUnits_Code",
                table: "OrgUnits",
                column: "Code",
                unique: true);
        }
    }
}
