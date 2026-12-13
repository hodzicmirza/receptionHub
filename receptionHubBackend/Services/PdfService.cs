using iTextSharp.text;
using iTextSharp.text.pdf;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Services;

public class PdfService : IPdfService
{
    public async Task<byte[]> GenerisiGostPdfAsync(Gost gost)
    {
        using (var stream = new MemoryStream())
        {
            // Kreiraj dokument
            var document = new Document(PageSize.A4, 50, 50, 25, 25);
            var writer = PdfWriter.GetInstance(document, stream);
            document.Open();

            // Dodaj font
            var baseFont = BaseFont.CreateFont(BaseFont.HELVETICA, BaseFont.CP1250, BaseFont.NOT_EMBEDDED);
            var fontNaslov = new Font(baseFont, 18f, Font.BOLD, BaseColor.DarkGray);
            var fontPodnaslov = new Font(baseFont, 14f, Font.BOLD, BaseColor.Gray);
            var fontTekst = new Font(baseFont, 12f, Font.NORMAL, BaseColor.Black);

            // Naslov
            var naslov = new Paragraph("Podaci o gostu", fontNaslov);
            naslov.Alignment = Element.ALIGN_CENTER;
            naslov.SpacingAfter = 20f;
            document.Add(naslov);

            // Kreiraj tabelu
            var tabela = new PdfPTable(2);
            tabela.WidthPercentage = 100f;
            tabela.SetWidths(new float[] { 40f, 60f });

            // Funkcija za dodavanje reda
            void DodajRed(string labela, string? vrijednost)
            {
                if (!string.IsNullOrEmpty(vrijednost))
                {
                    var cell1 = new PdfPCell(new Phrase(labela, fontTekst)) { Border = Rectangle.NO_BORDER };
                    var cell2 = new PdfPCell(new Phrase(vrijednost, fontTekst)) { Border = Rectangle.NO_BORDER };
                    tabela.AddCell(cell1);
                    tabela.AddCell(cell2);
                }
            }

            // Dodaj podatke
            DodajRed("ID Gosta:", gost.IdGosta.ToString());

            if (gost.TipGosta == TipGosta.FizickoLice)
            {
                DodajRed("Ime i prezime:", $"{gost.Ime} {gost.Prezime}");
            }
            else
            {
                DodajRed("Naziv firme:", gost.NazivFirme);
                DodajRed("Kontakt osoba:", gost.KontaktOsoba);
            }

            DodajRed("Tip gosta:", gost.TipGosta.ToString());
            DodajRed("Broj telefona:", gost.BrojTelefona);
            DodajRed("Email:", gost.Email);
            DodajRed("Država:", gost.Drzava);
            DodajRed("Tip dokumenta:", gost.TipDokumenta);
            DodajRed("VIP gost:", gost.VIPGost ? "DA" : "NE");
            DodajRed("Dodatno:", gost.Dodatno);
            DodajRed("Datum kreiranja:", gost.VrijemeKreiranja.ToString("dd.MM.yyyy HH:mm"));
            DodajRed("Kreirao recepcioner ID:", gost.RecepcionerId.ToString());

            document.Add(tabela);
            document.Close();

            return stream.ToArray();
        }
    }

    public async Task<byte[]> GenerisiListuGostijuPdfAsync(List<Gost> gosti)
    {
        using (var stream = new MemoryStream())
        {
            var document = new Document(PageSize.A4.Rotate(), 20, 20, 30, 30);
            var writer = PdfWriter.GetInstance(document, stream);
            document.Open();

            var baseFont = BaseFont.CreateFont(BaseFont.HELVETICA, BaseFont.CP1250, BaseFont.NOT_EMBEDDED);
            var fontNaslov = new Font(baseFont, 16f, Font.BOLD);
            var fontZaglavlje = new Font(baseFont, 10f, Font.BOLD);
            var fontSadrzaj = new Font(baseFont, 9f, Font.NORMAL);

            // Naslov
            var naslov = new Paragraph($"Lista gostiju - {DateTime.Now:dd.MM.yyyy}", fontNaslov);
            naslov.Alignment = Element.ALIGN_CENTER;
            naslov.SpacingAfter = 20f;
            document.Add(naslov);

            // Tabela
            var tabela = new PdfPTable(8);
            tabela.WidthPercentage = 100f;

            // Zaglavlje
            string[] zaglavlja = { "ID", "Ime/Prezime", "Telefon", "Email", "Država", "Tip", "VIP", "Datum" };
            foreach (var zag in zaglavlja)
            {
                var cell = new PdfPCell(new Phrase(zag, fontZaglavlje))
                {
                    BackgroundColor = BaseColor.LightGray,
                    HorizontalAlignment = Element.ALIGN_CENTER
                };
                tabela.AddCell(cell);
            }

            // Podaci
            foreach (var gost in gosti)
            {
                tabela.AddCell(new Phrase(gost.IdGosta.ToString(), fontSadrzaj));
                tabela.AddCell(new Phrase(gost.TipGosta == TipGosta.FizickoLice 
                    ? $"{gost.Ime} {gost.Prezime}" 
                    : gost.NazivFirme ?? "-", fontSadrzaj));
                tabela.AddCell(new Phrase(gost.BrojTelefona ?? "-", fontSadrzaj));
                tabela.AddCell(new Phrase(gost.Email ?? "-", fontSadrzaj));
                tabela.AddCell(new Phrase(gost.Drzava ?? "-", fontSadrzaj));
                tabela.AddCell(new Phrase(gost.TipGosta.ToString(), fontSadrzaj));
                tabela.AddCell(new Phrase(gost.VIPGost ? "Da" : "Ne", fontSadrzaj));
                tabela.AddCell(new Phrase(gost.VrijemeKreiranja.ToString("dd.MM.yyyy"), fontSadrzaj));
            }

            document.Add(tabela);
            document.Close();

            return stream.ToArray();
        }
    }

    public async Task<byte[]> GenerisiRezervacijuPdfAsync(Rezervacija rezervacija)
    {
        using (var stream = new MemoryStream())
        {
            var document = new Document(PageSize.A4, 50, 50, 25, 25);
            var writer = PdfWriter.GetInstance(document, stream);
            document.Open();

            var baseFont = BaseFont.CreateFont(BaseFont.HELVETICA, BaseFont.CP1250, BaseFont.NOT_EMBEDDED);
            var fontNaslov = new Font(baseFont, 20f, Font.BOLD, BaseColor.DarkGray);
            var fontPodnaslov = new Font(baseFont, 14f, Font.BOLD);
            var fontTekst = new Font(baseFont, 12f, Font.NORMAL);

            // Zaglavlje
            var naslov = new Paragraph("POTVRDA REZERVACIJE", fontNaslov);
            naslov.Alignment = Element.ALIGN_CENTER;
            naslov.SpacingAfter = 20f;
            document.Add(naslov);

            // Broj rezervacije
            var broj = new Paragraph($"Broj: {rezervacija.BrojRezervacije}", fontPodnaslov);
            broj.SpacingAfter = 20f;
            document.Add(broj);

            // Tabela
            var tabela = new PdfPTable(2);
            tabela.WidthPercentage = 100f;
            tabela.SetWidths(new float[] { 30f, 70f });

            void DodajRed(string labela, string vrijednost)
            {
                var cell1 = new PdfPCell(new Phrase(labela, fontTekst)) { Border = Rectangle.NO_BORDER };
                var cell2 = new PdfPCell(new Phrase(vrijednost, fontTekst)) { Border = Rectangle.NO_BORDER };
                tabela.AddCell(cell1);
                tabela.AddCell(cell2);
            }

            // Podaci o rezervaciji
            DodajRed("Soba:", rezervacija.Soba?.BrojSobe ?? "-");
            DodajRed("Datum dolaska:", rezervacija.DatumDolaska.ToString("dd.MM.yyyy"));
            DodajRed("Datum odlaska:", rezervacija.DatumOdlaska.ToString("dd.MM.yyyy"));
            DodajRed("Broj noćenja:", rezervacija.BrojNocenja.ToString());
            DodajRed("Odrasli:", rezervacija.BrojOdraslih.ToString());
            DodajRed("Djeca:", rezervacija.BrojDjece.ToString());
            DodajRed("Cijena po noći:", $"{rezervacija.CijenaPoNoci:F2} BAM");
            if (rezervacija.Popust.HasValue)
                DodajRed("Popust:", $"{rezervacija.Popust:F2} BAM");
            DodajRed("Ukupno:", $"{rezervacija.UkupnaCijena:F2} BAM");
            DodajRed("Način rezervacije:", rezervacija.NacinRezervacije.ToString());
            DodajRed("Status:", rezervacija.Status.ToString());
            if (!string.IsNullOrEmpty(rezervacija.Zahtjevi))
                DodajRed("Posebni zahtjevi:", rezervacija.Zahtjevi);

            document.Add(tabela);

            // Gosti
            if (rezervacija.GostiURezervaciji != null && rezervacija.GostiURezervaciji.Any())
            {
                document.Add(new Paragraph("\nGosti:", fontPodnaslov));

                var tabelaGosti = new PdfPTable(4);
                tabelaGosti.WidthPercentage = 100f;

                string[] zaglavlja = { "Ime i prezime", "Tip gosta", "Glavni gost", "Napomena" };
                foreach (var zag in zaglavlja)
                {
                    var cell = new PdfPCell(new Phrase(zag, fontTekst))
                    {
                        BackgroundColor = BaseColor.LightGray,
                        HorizontalAlignment = Element.ALIGN_CENTER
                    };
                    tabelaGosti.AddCell(cell);
                }

                foreach (var rg in rezervacija.GostiURezervaciji.Where(x => x.Gost != null))
                {
                    var ime = rg.Gost?.TipGosta == TipGosta.FizickoLice
                        ? $"{rg.Gost?.Ime} {rg.Gost?.Prezime}"
                        : rg.Gost?.NazivFirme ?? "-";

                    tabelaGosti.AddCell(new Phrase(ime, fontTekst));
                    tabelaGosti.AddCell(new Phrase(rg.Gost?.TipGosta.ToString() ?? "-", fontTekst));
                    tabelaGosti.AddCell(new Phrase(rg.JeGlavniGost ? "DA" : "NE", fontTekst));
                    tabelaGosti.AddCell(new Phrase(rg.PosebneNapomene ?? "-", fontTekst));
                }

                document.Add(tabelaGosti);
            }

            document.Close();
            return stream.ToArray();
        }
    }

    public async Task<byte[]> GenerisiIzvjestajRezervacijaPdfAsync(List<Rezervacija> rezervacije, DateTime? od, DateTime? @do)
    {
        using (var stream = new MemoryStream())
        {
            var document = new Document(PageSize.A4, 20, 20, 30, 30);
            var writer = PdfWriter.GetInstance(document, stream);
            document.Open();

            var baseFont = BaseFont.CreateFont(BaseFont.HELVETICA, BaseFont.CP1250, BaseFont.NOT_EMBEDDED);
            var fontNaslov = new Font(baseFont, 16f, Font.BOLD);
            var fontZaglavlje = new Font(baseFont, 12f, Font.BOLD, BaseColor.White);
            var fontSadrzaj = new Font(baseFont, 11f, Font.NORMAL, BaseColor.DarkGray);

            string periodStr = "";
            if (od.HasValue && @do.HasValue) periodStr = $" (Period: {od.Value:dd.MM.yyyy} - {@do.Value:dd.MM.yyyy})";
            else if (od.HasValue) periodStr = $" (Od: {od.Value:dd.MM.yyyy})";
            else if (@do.HasValue) periodStr = $" (Do: {@do.Value:dd.MM.yyyy})";

            var naslov = new Paragraph($"IZVJEŠTAJ REZERVACIJA{periodStr}\nDatum štampe: {DateTime.Now:dd.MM.yyyy HH:mm}", new Font(baseFont, 18f, Font.BOLD, BaseColor.Black));
            naslov.Alignment = Element.ALIGN_CENTER;
            naslov.SpacingAfter = 30f;
            document.Add(naslov);

            var tabela = new PdfPTable(5);
            tabela.WidthPercentage = 100f;
            tabela.SetWidths(new float[] { 15f, 35f, 20f, 20f, 10f });

            string[] zaglavlja = { "Soba", "Glavni Gost", "Dolazak", "Odlazak", "Status" };
            foreach (var zag in zaglavlja)
            {
                var cell = new PdfPCell(new Phrase(zag, fontZaglavlje))
                {
                    BackgroundColor = new BaseColor(41, 128, 185),
                    HorizontalAlignment = Element.ALIGN_CENTER,
                    VerticalAlignment = Element.ALIGN_MIDDLE,
                    Padding = 8f,
                    BorderColor = BaseColor.White
                };
                tabela.AddCell(cell);
            }

            var sortiraneRez = rezervacije.OrderBy(r => r.Soba?.BrojSobe ?? "ZZZ").ThenBy(r => r.DatumDolaska).ToList();
            bool obojiRed = false;

            foreach (var rez in sortiraneRez)
            {
                var bgColor = obojiRed ? new BaseColor(245, 245, 245) : BaseColor.White;

                var glavniGost = rez.GostiURezervaciji?.FirstOrDefault(rg => rg.JeGlavniGost)?.Gost;
                var imeGosta = glavniGost != null 
                    ? (glavniGost.TipGosta == TipGosta.FizickoLice ? $"{glavniGost.Ime} {glavniGost.Prezime}" : glavniGost.NazivFirme)
                    : "Nije dodijeljen";

                var statusStr = rez.Status == StatusRezervacije.Potvrdjena ? "Potvrđena" :
                                rez.Status == StatusRezervacije.Prijavljena ? "Prijavljena" :
                                rez.Status == StatusRezervacije.Odjavljena ? "Odjavljena" :
                                rez.Status == StatusRezervacije.Otkazana ? "Otkazana" : "Nepoznato";

                tabela.AddCell(new PdfPCell(new Phrase(rez.Soba?.BrojSobe ?? "-", fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                tabela.AddCell(new PdfPCell(new Phrase(imeGosta, fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, BorderColor = BaseColor.LightGray });
                tabela.AddCell(new PdfPCell(new Phrase(rez.DatumDolaska.ToString("dd.MM.yyyy"), fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                tabela.AddCell(new PdfPCell(new Phrase(rez.DatumOdlaska.ToString("dd.MM.yyyy"), fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                tabela.AddCell(new PdfPCell(new Phrase(statusStr, fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });

                obojiRed = !obojiRed;
            }

            document.Add(tabela);
            document.Close();
            return stream.ToArray();
        }
    }

    public async Task<byte[]> GenerisiZauzeteSobePdfAsync(List<Soba> sobe)
    {
        using (var stream = new MemoryStream())
        {
            var document = new Document(PageSize.A4, 20, 20, 30, 30);
            var writer = PdfWriter.GetInstance(document, stream);
            document.Open();

            var baseFont = BaseFont.CreateFont(BaseFont.HELVETICA, BaseFont.CP1250, BaseFont.NOT_EMBEDDED);
            var fontNaslov = new Font(baseFont, 16f, Font.BOLD);
            var fontZaglavlje = new Font(baseFont, 12f, Font.BOLD, BaseColor.White);
            var fontSadrzaj = new Font(baseFont, 11f, Font.NORMAL, BaseColor.DarkGray);

            // Naslov
            var naslov = new Paragraph($"LISTA ZAUZETIH I REZERVISANIH SOBA\nDatum: {DateTime.Now:dd.MM.yyyy HH:mm}", new Font(baseFont, 18f, Font.BOLD, BaseColor.Black));
            naslov.Alignment = Element.ALIGN_CENTER;
            naslov.SpacingAfter = 30f;
            document.Add(naslov);

            // Tabela
            var tabela = new PdfPTable(4);
            tabela.WidthPercentage = 100f;
            tabela.SetWidths(new float[] { 15f, 40f, 22.5f, 22.5f });

            // Zaglavlje
            string[] zaglavlja = { "Soba", "Glavni Gost", "Dolazak", "Odlazak" };
            foreach (var zag in zaglavlja)
            {
                var cell = new PdfPCell(new Phrase(zag, fontZaglavlje))
                {
                    BackgroundColor = new BaseColor(41, 128, 185), // Plava boja zaglavlja
                    HorizontalAlignment = Element.ALIGN_CENTER,
                    VerticalAlignment = Element.ALIGN_MIDDLE,
                    Padding = 8f,
                    BorderColor = BaseColor.White
                };
                tabela.AddCell(cell);
            }

            // Podaci
            bool obojiRed = false;
            foreach (var soba in sobe)
            {
                var aktivneRezervacije = soba.Rezervacije?
                    .Where(r => r.Status != StatusRezervacije.Otkazana && r.Status != StatusRezervacije.Odjavljena)
                    .OrderBy(r => r.DatumDolaska)
                    .ToList();

                var bgColor = obojiRed ? new BaseColor(245, 245, 245) : BaseColor.White;

                if (aktivneRezervacije != null && aktivneRezervacije.Any())
                {
                    foreach (var rez in aktivneRezervacije)
                    {
                        var glavniGost = rez.GostiURezervaciji?.FirstOrDefault(rg => rg.JeGlavniGost)?.Gost;
                        var imeGosta = glavniGost != null 
                            ? (glavniGost.TipGosta == TipGosta.FizickoLice ? $"{glavniGost.Ime} {glavniGost.Prezime}" : glavniGost.NazivFirme)
                            : "Nije dodijeljen";

                        tabela.AddCell(new PdfPCell(new Phrase(soba.BrojSobe, fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                        tabela.AddCell(new PdfPCell(new Phrase(imeGosta, fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, BorderColor = BaseColor.LightGray });
                        tabela.AddCell(new PdfPCell(new Phrase(rez.DatumDolaska.ToString("dd.MM.yyyy"), fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                        tabela.AddCell(new PdfPCell(new Phrase(rez.DatumOdlaska.ToString("dd.MM.yyyy"), fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                    }
                }
                else
                {
                    tabela.AddCell(new PdfPCell(new Phrase(soba.BrojSobe, fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                    tabela.AddCell(new PdfPCell(new Phrase("Nema aktivnih", fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, BorderColor = BaseColor.LightGray });
                    tabela.AddCell(new PdfPCell(new Phrase("-", fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                    tabela.AddCell(new PdfPCell(new Phrase("-", fontSadrzaj)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                }
                
                obojiRed = !obojiRed;
            }

            document.Add(tabela);
            document.Close();

            return stream.ToArray();
        }
    }

    public async Task<byte[]> GenerisiStanjeSobaPrintPdfAsync(List<Soba> sobe)
    {
        using (var stream = new MemoryStream())
        {
            var document = new Document(PageSize.A4.Rotate(), 5, 5, 10, 10); // Landscape
            var writer = PdfWriter.GetInstance(document, stream);
            document.Open();

            var baseFont = BaseFont.CreateFont(BaseFont.HELVETICA, BaseFont.CP1250, BaseFont.NOT_EMBEDDED);
            var fontSobaBr = new Font(baseFont, 14f, Font.BOLD);
            var fontLabela = new Font(baseFont, 6f, Font.NORMAL);
            var fontTekst = new Font(baseFont, 6f, Font.NORMAL);
            var fontTip = new Font(baseFont, 6f, Font.BOLD);

            var glavnaTabela = new PdfPTable(3);
            glavnaTabela.WidthPercentage = 100f;
            glavnaTabela.SetWidths(new float[] { 33.3f, 33.3f, 33.3f });

            int numRows = (int)Math.Ceiling(sobe.Count / 3.0);
            
            for (int row = 0; row < numRows; row++)
            {
                for (int col = 0; col < 3; col++)
                {
                    int index = col * numRows + row;
                    if (index < sobe.Count)
                    {
                        var soba = sobe[index];
                        var kartica = new PdfPTable(2);
                        kartica.WidthPercentage = 100f;
                        kartica.SetWidths(new float[] { 25f, 75f });

                        // Red 1
                        var celijaBrojSobe = new PdfPCell();
                        celijaBrojSobe.AddElement(new Paragraph(soba.BrojSobe, fontSobaBr) { Alignment = Element.ALIGN_CENTER });
                        celijaBrojSobe.VerticalAlignment = Element.ALIGN_MIDDLE;
                        celijaBrojSobe.PaddingBottom = 2f;
                        celijaBrojSobe.PaddingTop = 2f;
                        kartica.AddCell(celijaBrojSobe);

                        var celijaTip = new PdfPCell();
                        string opisKreveta = soba.ImaDodatniKrevet ? " + POMOĆNI KREVET" : "";
                        string osnovniKreveti = (soba.BrojBracnihKreveta ?? 0) > 0 ? "BRAČNI KREVET" : "ODVOJENI KREVETI";
                        celijaTip.AddElement(new Paragraph($"{soba.TipSobe.ToString().ToUpper()}\n{osnovniKreveti}{opisKreveta}", fontTip) { Alignment = Element.ALIGN_LEFT });
                        celijaTip.AddElement(new Paragraph($"1={soba.CijenaPoNociBAM:F2}", fontTekst) { Alignment = Element.ALIGN_RIGHT });
                        celijaTip.VerticalAlignment = Element.ALIGN_MIDDLE;
                        celijaTip.PaddingBottom = 2f;
                        celijaTip.PaddingTop = 2f;
                        kartica.AddCell(celijaTip);

                        // Red 2: Gost
                        kartica.AddCell(new PdfPCell(new Phrase("GOST", fontLabela)) { PaddingBottom = 2f, PaddingTop = 2f, BackgroundColor = BaseColor.LightGray });
                        kartica.AddCell(new PdfPCell(new Phrase(" ", fontTekst)) { PaddingBottom = 2f, PaddingTop = 2f });

                        // Redovi
                        string[] labele = { "BROJ OSOBA", "CHECK IN", "CHECK OUT", "BROJ NOĆENJA", "POPUST %", "CIJENA" };
                        foreach (var labela in labele)
                        {
                            kartica.AddCell(new PdfPCell(new Phrase(labela, fontLabela)) { BackgroundColor = BaseColor.LightGray, Padding = 1f, PaddingLeft = 2f });
                            kartica.AddCell(new PdfPCell(new Phrase(" ", fontTekst)) { Padding = 1f });
                        }

                        var omotacKartice = new PdfPCell(kartica);
                        omotacKartice.Padding = 2f;
                        omotacKartice.Border = Rectangle.NO_BORDER;
                        glavnaTabela.AddCell(omotacKartice);
                    }
                    else
                    {
                        var praznaCelija = new PdfPCell(new Phrase(" "));
                        praznaCelija.Border = Rectangle.NO_BORDER;
                        glavnaTabela.AddCell(praznaCelija);
                    }
                }
            }

            document.Add(glavnaTabela);

            var ukupnoPar = new Paragraph($"\nUKUPNO: 0", fontTip);
            ukupnoPar.Alignment = Element.ALIGN_RIGHT;
            document.Add(ukupnoPar);

            document.Close();
            return stream.ToArray();
        }
    }
}