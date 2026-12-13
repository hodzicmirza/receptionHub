using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace receptionHubBackend.Migrations
{
    /// <inheritdoc />
    public partial class AddNotifikacijaVeza : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "PovezaniId",
                table: "Notifikacije",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PovezaniTip",
                table: "Notifikacije",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PovezaniId",
                table: "Notifikacije");

            migrationBuilder.DropColumn(
                name: "PovezaniTip",
                table: "Notifikacije");
        }
    }
}
