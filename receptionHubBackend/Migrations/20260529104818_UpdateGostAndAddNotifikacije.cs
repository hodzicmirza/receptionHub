using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace receptionHubBackend.Migrations
{
    /// <inheritdoc />
    public partial class UpdateGostAndAddNotifikacije : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "BookingProvizija",
                table: "Rezervacije",
                type: "numeric",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "BookingStatusNaplate",
                table: "Rezervacije",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "JeGeniusClan",
                table: "Rezervacije",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "JezikGosta",
                table: "Rezervacije",
                type: "text",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Notifikacije",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Naslov = table.Column<string>(type: "text", nullable: false),
                    Poruka = table.Column<string>(type: "text", nullable: false),
                    Procitana = table.Column<bool>(type: "boolean", nullable: false),
                    DatumKreiranja = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Tip = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Notifikacije", x => x.Id);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Notifikacije");

            migrationBuilder.DropColumn(
                name: "BookingProvizija",
                table: "Rezervacije");

            migrationBuilder.DropColumn(
                name: "BookingStatusNaplate",
                table: "Rezervacije");

            migrationBuilder.DropColumn(
                name: "JeGeniusClan",
                table: "Rezervacije");

            migrationBuilder.DropColumn(
                name: "JezikGosta",
                table: "Rezervacije");
        }
    }
}
