using iTextSharp.text;
using iTextSharp.text.pdf;
using receptionHubBackend.Localization;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Services;

public class PdfService : IPdfService
{
    private readonly bool _bosnian;

    public PdfService(IHttpContextAccessor httpContextAccessor)
    {
        _bosnian = Translator.IsBosnian(httpContextAccessor.HttpContext);
    }

    /// <summary>PDF labels are written in English and translated to Bosnian when the request asks for it.</summary>
    private string L(string text) => _bosnian ? Translator.Localize(text, true) : text;

    public async Task<byte[]> GenerateGuestPdfAsync(Guest guest)
    {
        using (var stream = new MemoryStream())
        {
            // Create the document
            var document = new Document(PageSize.A4, 50, 50, 25, 25);
            var writer = PdfWriter.GetInstance(document, stream);
            document.Open();

            // Add the font
            var baseFont = BaseFont.CreateFont(BaseFont.HELVETICA, BaseFont.CP1250, BaseFont.NOT_EMBEDDED);
            var fontTitle = new Font(baseFont, 18f, Font.BOLD, BaseColor.DarkGray);
            var fontSubtitle = new Font(baseFont, 14f, Font.BOLD, BaseColor.Gray);
            var fontText = new Font(baseFont, 12f, Font.NORMAL, BaseColor.Black);

            // Title
            var title = new Paragraph(L("Guest details"), fontTitle);
            title.Alignment = Element.ALIGN_CENTER;
            title.SpacingAfter = 20f;
            document.Add(title);

            // Create the table
            var table = new PdfPTable(2);
            table.WidthPercentage = 100f;
            table.SetWidths(new float[] { 40f, 60f });

            // Helper that adds a row
            void AddRow(string label, string? value)
            {
                if (!string.IsNullOrEmpty(value))
                {
                    var cell1 = new PdfPCell(new Phrase(label, fontText)) { Border = Rectangle.NO_BORDER };
                    var cell2 = new PdfPCell(new Phrase(value, fontText)) { Border = Rectangle.NO_BORDER };
                    table.AddCell(cell1);
                    table.AddCell(cell2);
                }
            }

            // Add the data
            AddRow(L("Guest ID:"), guest.GuestId.ToString());

            if (guest.GuestType == GuestType.Individual)
            {
                AddRow(L("Full name:"), $"{guest.FirstName} {guest.LastName}");
            }
            else
            {
                AddRow(L("Company name:"), guest.CompanyName);
                AddRow(L("Contact person:"), guest.ContactPerson);
            }

            AddRow(L("Guest type:"), L(guest.GuestType.ToString()));
            AddRow(L("Phone number:"), guest.PhoneNumber);
            AddRow("Email:", guest.Email);
            AddRow(L("Country:"), guest.Country);
            AddRow(L("Document type:"), guest.DocumentType == null ? null : Translator.DisplayName(guest.DocumentType, _bosnian));
            AddRow(L("VIP guest:"), guest.IsVip ? L("Yes") : L("No"));
            AddRow(L("Additional info:"), guest.ExtraInfo);
            AddRow(L("Created:"), guest.CreatedAt.ToString("dd.MM.yyyy HH:mm"));
            AddRow(L("Created by receptionist ID:"), guest.ReceptionistId.ToString());

            document.Add(table);
            document.Close();

            return stream.ToArray();
        }
    }

    public async Task<byte[]> GenerateGuestListPdfAsync(List<Guest> guests)
    {
        using (var stream = new MemoryStream())
        {
            var document = new Document(PageSize.A4.Rotate(), 20, 20, 30, 30);
            var writer = PdfWriter.GetInstance(document, stream);
            document.Open();

            var baseFont = BaseFont.CreateFont(BaseFont.HELVETICA, BaseFont.CP1250, BaseFont.NOT_EMBEDDED);
            var fontTitle = new Font(baseFont, 16f, Font.BOLD);
            var fontHeader = new Font(baseFont, 10f, Font.BOLD);
            var fontContent = new Font(baseFont, 9f, Font.NORMAL);

            // Title
            var title = new Paragraph($"{L("Guest list")} - {DateTime.Now:dd.MM.yyyy}", fontTitle);
            title.Alignment = Element.ALIGN_CENTER;
            title.SpacingAfter = 20f;
            document.Add(title);

            // Table
            var table = new PdfPTable(8);
            table.WidthPercentage = 100f;

            // Header
            string[] headers = { "ID", L("Name"), L("Phone"), "Email", L("Country"), L("Type"), "VIP", L("Created") };
            foreach (var hdr in headers)
            {
                var cell = new PdfPCell(new Phrase(hdr, fontHeader))
                {
                    BackgroundColor = BaseColor.LightGray,
                    HorizontalAlignment = Element.ALIGN_CENTER
                };
                table.AddCell(cell);
            }

            // Data
            foreach (var guest in guests)
            {
                table.AddCell(new Phrase(guest.GuestId.ToString(), fontContent));
                table.AddCell(new Phrase(guest.GuestType == GuestType.Individual 
                    ? $"{guest.FirstName} {guest.LastName}" 
                    : guest.CompanyName ?? "-", fontContent));
                table.AddCell(new Phrase(guest.PhoneNumber ?? "-", fontContent));
                table.AddCell(new Phrase(guest.Email ?? "-", fontContent));
                table.AddCell(new Phrase(guest.Country ?? "-", fontContent));
                table.AddCell(new Phrase(guest.GuestType.ToString(), fontContent));
                table.AddCell(new Phrase(guest.IsVip ? L("Yes") : L("No"), fontContent));
                table.AddCell(new Phrase(guest.CreatedAt.ToString("dd.MM.yyyy"), fontContent));
            }

            document.Add(table);
            document.Close();

            return stream.ToArray();
        }
    }

    public async Task<byte[]> GenerateReservationPdfAsync(Reservation reservation)
    {
        using (var stream = new MemoryStream())
        {
            var document = new Document(PageSize.A4, 50, 50, 25, 25);
            var writer = PdfWriter.GetInstance(document, stream);
            document.Open();

            var baseFont = BaseFont.CreateFont(BaseFont.HELVETICA, BaseFont.CP1250, BaseFont.NOT_EMBEDDED);
            var fontTitle = new Font(baseFont, 20f, Font.BOLD, BaseColor.DarkGray);
            var fontSubtitle = new Font(baseFont, 14f, Font.BOLD);
            var fontText = new Font(baseFont, 12f, Font.NORMAL);

            // Header
            var title = new Paragraph(L("RESERVATION CONFIRMATION"), fontTitle);
            title.Alignment = Element.ALIGN_CENTER;
            title.SpacingAfter = 20f;
            document.Add(title);

            // Reservation number
            var number = new Paragraph($"{L("Number:")} {reservation.ReservationNumber}", fontSubtitle);
            number.SpacingAfter = 20f;
            document.Add(number);

            // Table
            var table = new PdfPTable(2);
            table.WidthPercentage = 100f;
            table.SetWidths(new float[] { 30f, 70f });

            void AddRow(string label, string value)
            {
                var cell1 = new PdfPCell(new Phrase(label, fontText)) { Border = Rectangle.NO_BORDER };
                var cell2 = new PdfPCell(new Phrase(value, fontText)) { Border = Rectangle.NO_BORDER };
                table.AddCell(cell1);
                table.AddCell(cell2);
            }

            // Reservation details
            AddRow(L("Room:"), reservation.Room?.RoomNumber ?? "-");
            AddRow(L("Arrival date:"), reservation.ArrivalDate.ToString("dd.MM.yyyy"));
            AddRow(L("Departure date:"), reservation.DepartureDate.ToString("dd.MM.yyyy"));
            AddRow(L("Nights:"), reservation.Nights.ToString());
            AddRow(L("Adults:"), reservation.Adults.ToString());
            AddRow(L("Children:"), reservation.Children.ToString());
            AddRow(L("Price per night:"), $"{reservation.PricePerNight:F2} BAM");
            if (reservation.Discount.HasValue)
                AddRow(L("Discount:"), $"{reservation.Discount:F2} BAM");
            AddRow(L("Total:"), $"{reservation.TotalPrice:F2} BAM");
            AddRow(L("Booking channel:"), L(reservation.BookingChannel.ToString()));
            AddRow("Status:", Translator.DisplayName(reservation.Status.ToString(), _bosnian));
            if (!string.IsNullOrEmpty(reservation.SpecialRequests))
                AddRow(L("Special requests:"), reservation.SpecialRequests);

            document.Add(table);

            // Guests
            if (reservation.ReservationGuests != null && reservation.ReservationGuests.Any())
            {
                document.Add(new Paragraph("\nGuests:", fontSubtitle));

                var guestsTable = new PdfPTable(4);
                guestsTable.WidthPercentage = 100f;

                string[] headers = { L("Full name"), L("Guest type"), L("Main guest"), L("Note") };
                foreach (var hdr in headers)
                {
                    var cell = new PdfPCell(new Phrase(hdr, fontText))
                    {
                        BackgroundColor = BaseColor.LightGray,
                        HorizontalAlignment = Element.ALIGN_CENTER
                    };
                    guestsTable.AddCell(cell);
                }

                foreach (var rg in reservation.ReservationGuests.Where(x => x.Guest != null))
                {
                    var firstName = rg.Guest?.GuestType == GuestType.Individual
                        ? $"{rg.Guest?.FirstName} {rg.Guest?.LastName}"
                        : rg.Guest?.CompanyName ?? "-";

                    guestsTable.AddCell(new Phrase(firstName, fontText));
                    guestsTable.AddCell(new Phrase(rg.Guest == null ? "-" : L(rg.Guest.GuestType.ToString()), fontText));
                    guestsTable.AddCell(new Phrase(rg.IsMainGuest ? L("Yes") : L("No"), fontText));
                    guestsTable.AddCell(new Phrase(rg.SpecialNotes ?? "-", fontText));
                }

                document.Add(guestsTable);
            }

            document.Close();
            return stream.ToArray();
        }
    }

    public async Task<byte[]> GenerateReservationReportPdfAsync(List<Reservation> reservations, DateTime? from, DateTime? @to)
    {
        using (var stream = new MemoryStream())
        {
            var document = new Document(PageSize.A4, 20, 20, 30, 30);
            var writer = PdfWriter.GetInstance(document, stream);
            document.Open();

            var baseFont = BaseFont.CreateFont(BaseFont.HELVETICA, BaseFont.CP1250, BaseFont.NOT_EMBEDDED);
            var fontTitle = new Font(baseFont, 16f, Font.BOLD);
            var fontHeader = new Font(baseFont, 12f, Font.BOLD, BaseColor.White);
            var fontContent = new Font(baseFont, 11f, Font.NORMAL, BaseColor.DarkGray);

            string periodStr = "";
            if (from.HasValue && @to.HasValue) periodStr = $" ({L("Period:")} {from.Value:dd.MM.yyyy} - {@to.Value:dd.MM.yyyy})";
            else if (from.HasValue) periodStr = $" ({L("From:")} {from.Value:dd.MM.yyyy})";
            else if (@to.HasValue) periodStr = $" ({L("To:")} {@to.Value:dd.MM.yyyy})";

            var title = new Paragraph($"{L("RESERVATION REPORT")}{periodStr}\n{L("Printed:")} {DateTime.Now:dd.MM.yyyy HH:mm}", new Font(baseFont, 18f, Font.BOLD, BaseColor.Black));
            title.Alignment = Element.ALIGN_CENTER;
            title.SpacingAfter = 30f;
            document.Add(title);

            var table = new PdfPTable(5);
            table.WidthPercentage = 100f;
            table.SetWidths(new float[] { 15f, 35f, 20f, 20f, 10f });

            string[] headers = { L("Room"), L("Main guest"), L("Arrival"), L("Departure"), "Status" };
            foreach (var hdr in headers)
            {
                var cell = new PdfPCell(new Phrase(hdr, fontHeader))
                {
                    BackgroundColor = new BaseColor(41, 128, 185),
                    HorizontalAlignment = Element.ALIGN_CENTER,
                    VerticalAlignment = Element.ALIGN_MIDDLE,
                    Padding = 8f,
                    BorderColor = BaseColor.White
                };
                table.AddCell(cell);
            }

            var sortedRes = reservations.OrderBy(r => r.Room?.RoomNumber ?? "ZZZ").ThenBy(r => r.ArrivalDate).ToList();
            bool colorRow = false;

            foreach (var res in sortedRes)
            {
                var bgColor = colorRow ? new BaseColor(245, 245, 245) : BaseColor.White;

                var mainGuest = res.ReservationGuests?.FirstOrDefault(rg => rg.IsMainGuest)?.Guest;
                var guestFirstName = mainGuest != null 
                    ? (mainGuest.GuestType == GuestType.Individual ? $"{mainGuest.FirstName} {mainGuest.LastName}" : mainGuest.CompanyName)
                    : L("Not assigned");

                var statusStr = res.Status == ReservationStatus.Confirmed ? L("Confirmed") :
                                res.Status == ReservationStatus.CheckedIn ? L("Checked in") :
                                res.Status == ReservationStatus.CheckedOut ? L("Checked out") :
                                res.Status == ReservationStatus.Cancelled ? L("Cancelled") : L("Unknown");

                table.AddCell(new PdfPCell(new Phrase(res.Room?.RoomNumber ?? "-", fontContent)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                table.AddCell(new PdfPCell(new Phrase(guestFirstName, fontContent)) { BackgroundColor = bgColor, Padding = 6f, BorderColor = BaseColor.LightGray });
                table.AddCell(new PdfPCell(new Phrase(res.ArrivalDate.ToString("dd.MM.yyyy"), fontContent)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                table.AddCell(new PdfPCell(new Phrase(res.DepartureDate.ToString("dd.MM.yyyy"), fontContent)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                table.AddCell(new PdfPCell(new Phrase(statusStr, fontContent)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });

                colorRow = !colorRow;
            }

            document.Add(table);
            document.Close();
            return stream.ToArray();
        }
    }

    public async Task<byte[]> GenerateOccupiedRoomsPdfAsync(List<Room> rooms)
    {
        using (var stream = new MemoryStream())
        {
            var document = new Document(PageSize.A4, 20, 20, 30, 30);
            var writer = PdfWriter.GetInstance(document, stream);
            document.Open();

            var baseFont = BaseFont.CreateFont(BaseFont.HELVETICA, BaseFont.CP1250, BaseFont.NOT_EMBEDDED);
            var fontTitle = new Font(baseFont, 16f, Font.BOLD);
            var fontHeader = new Font(baseFont, 12f, Font.BOLD, BaseColor.White);
            var fontContent = new Font(baseFont, 11f, Font.NORMAL, BaseColor.DarkGray);

            // Title
            var title = new Paragraph($"{L("OCCUPIED AND RESERVED ROOMS")}\n{L("Date:")} {DateTime.Now:dd.MM.yyyy HH:mm}", new Font(baseFont, 18f, Font.BOLD, BaseColor.Black));
            title.Alignment = Element.ALIGN_CENTER;
            title.SpacingAfter = 30f;
            document.Add(title);

            // Table
            var table = new PdfPTable(4);
            table.WidthPercentage = 100f;
            table.SetWidths(new float[] { 15f, 40f, 22.5f, 22.5f });

            // Header
            string[] headers = { L("Room"), L("Main guest"), L("Arrival"), L("Departure") };
            foreach (var hdr in headers)
            {
                var cell = new PdfPCell(new Phrase(hdr, fontHeader))
                {
                    BackgroundColor = new BaseColor(41, 128, 185), // Blue header color
                    HorizontalAlignment = Element.ALIGN_CENTER,
                    VerticalAlignment = Element.ALIGN_MIDDLE,
                    Padding = 8f,
                    BorderColor = BaseColor.White
                };
                table.AddCell(cell);
            }

            // Data
            bool colorRow = false;
            foreach (var room in rooms)
            {
                var activeReservations = room.Reservations?
                    .Where(r => r.Status != ReservationStatus.Cancelled && r.Status != ReservationStatus.CheckedOut)
                    .OrderBy(r => r.ArrivalDate)
                    .ToList();

                var bgColor = colorRow ? new BaseColor(245, 245, 245) : BaseColor.White;

                if (activeReservations != null && activeReservations.Any())
                {
                    foreach (var res in activeReservations)
                    {
                        var mainGuest = res.ReservationGuests?.FirstOrDefault(rg => rg.IsMainGuest)?.Guest;
                        var guestFirstName = mainGuest != null 
                            ? (mainGuest.GuestType == GuestType.Individual ? $"{mainGuest.FirstName} {mainGuest.LastName}" : mainGuest.CompanyName)
                            : L("Not assigned");

                        table.AddCell(new PdfPCell(new Phrase(room.RoomNumber, fontContent)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                        table.AddCell(new PdfPCell(new Phrase(guestFirstName, fontContent)) { BackgroundColor = bgColor, Padding = 6f, BorderColor = BaseColor.LightGray });
                        table.AddCell(new PdfPCell(new Phrase(res.ArrivalDate.ToString("dd.MM.yyyy"), fontContent)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                        table.AddCell(new PdfPCell(new Phrase(res.DepartureDate.ToString("dd.MM.yyyy"), fontContent)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                    }
                }
                else
                {
                    table.AddCell(new PdfPCell(new Phrase(room.RoomNumber, fontContent)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                    table.AddCell(new PdfPCell(new Phrase(L("None active"), fontContent)) { BackgroundColor = bgColor, Padding = 6f, BorderColor = BaseColor.LightGray });
                    table.AddCell(new PdfPCell(new Phrase("-", fontContent)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                    table.AddCell(new PdfPCell(new Phrase("-", fontContent)) { BackgroundColor = bgColor, Padding = 6f, HorizontalAlignment = Element.ALIGN_CENTER, BorderColor = BaseColor.LightGray });
                }
                
                colorRow = !colorRow;
            }

            document.Add(table);
            document.Close();

            return stream.ToArray();
        }
    }

    public async Task<byte[]> GenerateRoomStatusSheetPdfAsync(List<Room> rooms)
    {
        using (var stream = new MemoryStream())
        {
            var document = new Document(PageSize.A4.Rotate(), 5, 5, 10, 10); // Landscape
            var writer = PdfWriter.GetInstance(document, stream);
            document.Open();

            var baseFont = BaseFont.CreateFont(BaseFont.HELVETICA, BaseFont.CP1250, BaseFont.NOT_EMBEDDED);
            var fontRoomNo = new Font(baseFont, 14f, Font.BOLD);
            var fontLabel = new Font(baseFont, 6f, Font.NORMAL);
            var fontText = new Font(baseFont, 6f, Font.NORMAL);
            var fontTip = new Font(baseFont, 6f, Font.BOLD);

            var mainTable = new PdfPTable(3);
            mainTable.WidthPercentage = 100f;
            mainTable.SetWidths(new float[] { 33.3f, 33.3f, 33.3f });

            int numRows = (int)Math.Ceiling(rooms.Count / 3.0);
            
            for (int row = 0; row < numRows; row++)
            {
                for (int col = 0; col < 3; col++)
                {
                    int index = col * numRows + row;
                    if (index < rooms.Count)
                    {
                        var room = rooms[index];
                        var card = new PdfPTable(2);
                        card.WidthPercentage = 100f;
                        card.SetWidths(new float[] { 25f, 75f });

                        // Row 1
                        var roomNumberCell = new PdfPCell();
                        roomNumberCell.AddElement(new Paragraph(room.RoomNumber, fontRoomNo) { Alignment = Element.ALIGN_CENTER });
                        roomNumberCell.VerticalAlignment = Element.ALIGN_MIDDLE;
                        roomNumberCell.PaddingBottom = 2f;
                        roomNumberCell.PaddingTop = 2f;
                        card.AddCell(roomNumberCell);

                        var typeCell = new PdfPCell();
                        string bedDescription = room.HasExtraBed ? L(" + EXTRA BED") : "";
                        string baseBeds = (room.DoubleBedCount ?? 0) > 0 ? L("DOUBLE BED") : L("TWIN BEDS");
                        typeCell.AddElement(new Paragraph($"{L(room.RoomType.ToString()).ToUpper()}\n{baseBeds}{bedDescription}", fontTip) { Alignment = Element.ALIGN_LEFT });
                        typeCell.AddElement(new Paragraph($"1={room.PricePerNightBam:F2}", fontText) { Alignment = Element.ALIGN_RIGHT });
                        typeCell.VerticalAlignment = Element.ALIGN_MIDDLE;
                        typeCell.PaddingBottom = 2f;
                        typeCell.PaddingTop = 2f;
                        card.AddCell(typeCell);

                        // Row 2: guest
                        card.AddCell(new PdfPCell(new Phrase(L("GUEST"), fontLabel)) { PaddingBottom = 2f, PaddingTop = 2f, BackgroundColor = BaseColor.LightGray });
                        card.AddCell(new PdfPCell(new Phrase(" ", fontText)) { PaddingBottom = 2f, PaddingTop = 2f });

                        // Rows
                        string[] labels = { L("GUESTS"), "CHECK IN", "CHECK OUT", L("NIGHTS"), L("DISCOUNT %"), L("PRICE") };
                        foreach (var label in labels)
                        {
                            card.AddCell(new PdfPCell(new Phrase(label, fontLabel)) { BackgroundColor = BaseColor.LightGray, Padding = 1f, PaddingLeft = 2f });
                            card.AddCell(new PdfPCell(new Phrase(" ", fontText)) { Padding = 1f });
                        }

                        var cardWrapper = new PdfPCell(card);
                        cardWrapper.Padding = 2f;
                        cardWrapper.Border = Rectangle.NO_BORDER;
                        mainTable.AddCell(cardWrapper);
                    }
                    else
                    {
                        var emptyCell = new PdfPCell(new Phrase(" "));
                        emptyCell.Border = Rectangle.NO_BORDER;
                        mainTable.AddCell(emptyCell);
                    }
                }
            }

            document.Add(mainTable);

            var totalPar = new Paragraph($"\n{L("TOTAL:")} 0", fontTip);
            totalPar.Alignment = Element.ALIGN_RIGHT;
            document.Add(totalPar);

            document.Close();
            return stream.ToArray();
        }
    }
}