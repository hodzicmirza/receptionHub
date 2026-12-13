using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace receptionHubBackend.Migrations
{
    /// <inheritdoc />
    public partial class SigurnostIIntegritetPodataka : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Rezervacije_Recepcioneri_RecepcionerIdRecepcionera",
                table: "Rezervacije");

            migrationBuilder.DropForeignKey(
                name: "FK_Rezervacije_Sobe_SobaIdSobe",
                table: "Rezervacije");

            migrationBuilder.DropIndex(
                name: "IX_Rezervacije_RecepcionerIdRecepcionera",
                table: "Rezervacije");

            migrationBuilder.DropIndex(
                name: "IX_Rezervacije_SobaIdSobe",
                table: "Rezervacije");

            migrationBuilder.DropColumn(
                name: "RecepcionerIdRecepcionera",
                table: "Rezervacije");

            migrationBuilder.DropColumn(
                name: "SobaIdSobe",
                table: "Rezervacije");

            migrationBuilder.CreateIndex(
                name: "IX_Rezervacija_EksterniBroj",
                table: "Rezervacije",
                column: "EksterniBrojRezervacije");

            migrationBuilder.CreateIndex(
                name: "IX_Notifikacija_Procitana_Datum",
                table: "Notifikacije",
                columns: new[] { "Procitana", "DatumKreiranja" });

            migrationBuilder.CreateIndex(
                name: "IX_Gost_VrijemeKreiranja",
                table: "Gosti",
                column: "VrijemeKreiranja");

            // 1) Baza garantuje da ista soba nikad nema dvije aktivne (potvrđena/prijavljena)
            //    rezervacije koje se preklapaju - čak i kod istovremenih zahtjeva.
            // Na Supabase-u ekstenzije idu u šemu 'extensions' (ne u 'public')
            migrationBuilder.Sql(@"
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'extensions') THEN
                        CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;
                    ELSE
                        CREATE EXTENSION IF NOT EXISTS btree_gist;
                    END IF;
                END $$;");
            migrationBuilder.Sql(@"
                ALTER TABLE ""Rezervacije""
                ADD CONSTRAINT ""EX_Rezervacija_BezPreklapanja""
                EXCLUDE USING gist (
                    ""SobaId"" WITH =,
                    tstzrange(""DatumDolaska"", ""DatumOdlaska"", '[)') WITH &&
                ) WHERE (""Status"" IN (1, 2));");

            // 2) Supabase izlaže 'public' šemu preko PostgREST API-ja (anon ključ).
            //    Bez RLS-a bi svako sa anon ključem mogao čitati/mijenjati sve tabele
            //    (hashevi lozinki, dokumenti gostiju...). Backend se spaja kao vlasnik tabela
            //    pa RLS na njega ne utiče.
            migrationBuilder.Sql(@"
                DO $$
                DECLARE t record;
                BEGIN
                    FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
                        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
                        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                            EXECUTE format('REVOKE ALL ON public.%I FROM anon', t.tablename);
                        END IF;
                        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
                            EXECUTE format('REVOKE ALL ON public.%I FROM authenticated', t.tablename);
                        END IF;
                    END LOOP;
                END $$;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"ALTER TABLE ""Rezervacije"" DROP CONSTRAINT IF EXISTS ""EX_Rezervacija_BezPreklapanja"";");
            migrationBuilder.DropIndex(
                name: "IX_Rezervacija_EksterniBroj",
                table: "Rezervacije");

            migrationBuilder.DropIndex(
                name: "IX_Notifikacija_Procitana_Datum",
                table: "Notifikacije");

            migrationBuilder.DropIndex(
                name: "IX_Gost_VrijemeKreiranja",
                table: "Gosti");

            migrationBuilder.AddColumn<int>(
                name: "RecepcionerIdRecepcionera",
                table: "Rezervacije",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SobaIdSobe",
                table: "Rezervacije",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Rezervacije_RecepcionerIdRecepcionera",
                table: "Rezervacije",
                column: "RecepcionerIdRecepcionera");

            migrationBuilder.CreateIndex(
                name: "IX_Rezervacije_SobaIdSobe",
                table: "Rezervacije",
                column: "SobaIdSobe");

            migrationBuilder.AddForeignKey(
                name: "FK_Rezervacije_Recepcioneri_RecepcionerIdRecepcionera",
                table: "Rezervacije",
                column: "RecepcionerIdRecepcionera",
                principalTable: "Recepcioneri",
                principalColumn: "IdRecepcionera");

            migrationBuilder.AddForeignKey(
                name: "FK_Rezervacije_Sobe_SobaIdSobe",
                table: "Rezervacije",
                column: "SobaIdSobe",
                principalTable: "Sobe",
                principalColumn: "IdSobe");
        }
    }
}
