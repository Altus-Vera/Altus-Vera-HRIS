using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AltuVera.HRIS.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddRosterShiftFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ColorCode",
                table: "RosterShifts",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Description",
                table: "RosterShifts",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<TimeOnly>(
                name: "EndTime",
                table: "RosterShifts",
                type: "time",
                nullable: true);

            migrationBuilder.AddColumn<TimeOnly>(
                name: "StartTime",
                table: "RosterShifts",
                type: "time",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ColorCode",
                table: "RosterShifts");

            migrationBuilder.DropColumn(
                name: "Description",
                table: "RosterShifts");

            migrationBuilder.DropColumn(
                name: "EndTime",
                table: "RosterShifts");

            migrationBuilder.DropColumn(
                name: "StartTime",
                table: "RosterShifts");
        }
    }
}
