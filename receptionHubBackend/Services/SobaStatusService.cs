using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Data;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Services;

/// <summary>
/// Hotel radi po lokalnom vremenu (Europe/Sarajevo), a baza čuva UTC.
/// Check-in je u 14:00, check-out u 11:00 po lokalnom vremenu.
/// </summary>
public static class HotelVrijeme
{
    public const int CheckInSat = 14;
    public const int CheckOutSat = 11;

    private static readonly TimeZoneInfo Tz = UcitajZonu();

    private static TimeZoneInfo UcitajZonu()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Europe/Sarajevo");
        }
        catch
        {
            return TimeZoneInfo.Local;
        }
    }

    /// <summary>Današnji datum po lokalnom vremenu hotela.</summary>
    public static DateTime Danas => LokalniDatum(DateTime.UtcNow);

    public static DateTime LokalniDatum(DateTime utc) =>
        TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), Tz).Date;

    /// <summary>Lokalni datum + sat -> UTC.</summary>
    public static DateTime UUtc(DateTime datum, int sat) =>
        TimeZoneInfo.ConvertTimeToUtc(
            DateTime.SpecifyKind(datum.Date.AddHours(sat), DateTimeKind.Unspecified),
            Tz
        );

    public static DateTime CheckInUtc(DateTime datum) => UUtc(datum, CheckInSat);

    public static DateTime CheckOutUtc(DateTime datum) => UUtc(datum, CheckOutSat);

    /// <summary>Početak lokalnog dana (00:00) u UTC.</summary>
    public static DateTime PocetakDanaUtc(DateTime datum) => UUtc(datum, 0);

    public static int BrojNocenja(DateTime dolazakUtc, DateTime odlazakUtc) =>
        Math.Max(0, (LokalniDatum(odlazakUtc) - LokalniDatum(dolazakUtc)).Days);
}

public interface ISobaStatusService
{
    /// <summary>
    /// Usklađuje status sobe sa stanjem njenih rezervacija.
    /// Ne dira sobe u kvaru niti sobe koje se čiste (to ručno mijenja osoblje).
    /// </summary>
    Task OsvjeziStatusAsync(int sobaId, CancellationToken ct = default);
}

public class SobaStatusService : ISobaStatusService
{
    private readonly ReceptionHubDbContext _baza;

    public SobaStatusService(ReceptionHubDbContext baza)
    {
        _baza = baza;
    }

    public async Task OsvjeziStatusAsync(int sobaId, CancellationToken ct = default)
    {
        var soba = await _baza.Sobe.FindAsync(new object[] { sobaId }, ct);
        if (soba == null || soba.Status == StatusSobe.Kvar)
            return;

        var noviStatus = await IzracunajStatusAsync(_baza, sobaId, soba.Status, ct);
        if (noviStatus != soba.Status)
        {
            soba.Status = noviStatus;
            soba.VrijemeAzuriranja = DateTime.UtcNow;
            await _baza.SaveChangesAsync(ct);
        }
    }

    public static async Task<StatusSobe> IzracunajStatusAsync(
        ReceptionHubDbContext baza,
        int sobaId,
        StatusSobe trenutni,
        CancellationToken ct = default
    )
    {
        if (trenutni == StatusSobe.Kvar)
            return trenutni;

        // Gost je prijavljen -> soba je zauzeta
        var imaPrijavljenog = await baza.Rezervacije.AnyAsync(
            r => r.SobaId == sobaId && r.Status == StatusRezervacije.Prijavljena,
            ct
        );
        if (imaPrijavljenog)
            return StatusSobe.Zauzeta;

        // Čišćenje ostaje dok ga osoblje ručno ne završi
        if (trenutni == StatusSobe.Ciscenje)
            return trenutni;

        // Potvrđena rezervacija kojoj je dolazak danas (ili kasni) a odlazak još nije prošao -> rezervisana
        var krajDanasUtc = HotelVrijeme.PocetakDanaUtc(HotelVrijeme.Danas.AddDays(1));
        var sada = DateTime.UtcNow;
        var ocekujeSeGost = await baza.Rezervacije.AnyAsync(
            r =>
                r.SobaId == sobaId
                && r.Status == StatusRezervacije.Potvrdjena
                && r.DatumDolaska < krajDanasUtc
                && r.DatumOdlaska > sada,
            ct
        );

        return ocekujeSeGost ? StatusSobe.Rezervisana : StatusSobe.Slobodna;
    }
}
