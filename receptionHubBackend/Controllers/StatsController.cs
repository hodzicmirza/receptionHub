using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using receptionHubBackend.Data;
using receptionHubBackend.Models.Enums;
using receptionHubBackend.Services;

namespace receptionHubBackend.Controllers;

/// <summary>
/// Real data for the dashboard (instead of the earlier made-up charts and trends).
/// </summary>
[Route("api/[controller]")]
[ApiController]
[Authorize]
public class StatsController : ControllerBase
{
    private static readonly string[] Months = { "Jan", "Feb", "Mar", "Apr", "Maj", "Jun", "Jul", "Avg", "Sep", "Okt", "Nov", "Dec" };

    private readonly ReceptionHubDbContext _db;
    private readonly IMemoryCache _cache;

    public StatsController(ReceptionHubDbContext db, IMemoryCache cache)
    {
        _db = db;
        _cache = cache;
    }

    private record NightSource(DateTime Arrival, DateTime Departure, decimal Price, int Guests);

    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard()
    {
        var today = HotelTime.Today;
        var todayStartUtc = HotelTime.StartOfDayUtc(today);
        var tomorrowStartUtc = HotelTime.StartOfDayUtc(today.AddDays(1));
        var tonightUtc = HotelTime.UUtc(today, 22); // "who sleeps in the hotel tonight"

        // ---- Today ----
        var arrivals = await _db
            .Reservations.AsNoTracking()
            .Where(r =>
                (r.Status == ReservationStatus.Confirmed && r.ArrivalDate < tomorrowStartUtc && r.DepartureDate > DateTime.UtcNow)
            )
            .OrderBy(r => r.ArrivalDate)
            .Select(r => new
            {
                r.ReservationId,
                r.ReservationNumber,
                RoomNumber = r.Room!.RoomNumber,
                r.ArrivalDate,
                r.DepartureDate,
                Guests = r.Adults + r.Children,
                Guest = r
                    .ReservationGuests.OrderByDescending(g => g.IsMainGuest)
                    .Select(g =>
                        g.Guest!.GuestType == GuestType.Individual
                            ? (g.Guest.FirstName + " " + (g.Guest.LastName ?? "")).Trim()
                            : g.Guest.CompanyName
                    )
                    .FirstOrDefault(),
                IsLate = r.ArrivalDate < todayStartUtc,
            })
            .Take(50)
            .ToListAsync();

        var departures = await _db
            .Reservations.AsNoTracking()
            .Where(r => r.Status == ReservationStatus.CheckedIn && r.DepartureDate < tomorrowStartUtc)
            .OrderBy(r => r.DepartureDate)
            .Select(r => new
            {
                r.ReservationId,
                r.ReservationNumber,
                RoomNumber = r.Room!.RoomNumber,
                r.ArrivalDate,
                r.DepartureDate,
                Guests = r.Adults + r.Children,
                Guest = r
                    .ReservationGuests.OrderByDescending(g => g.IsMainGuest)
                    .Select(g =>
                        g.Guest!.GuestType == GuestType.Individual
                            ? (g.Guest.FirstName + " " + (g.Guest.LastName ?? "")).Trim()
                            : g.Guest.CompanyName
                    )
                    .FirstOrDefault(),
                IsLate = false,
            })
            .Take(50)
            .ToListAsync();

        var guestsInHotel = await _db
            .Reservations.Where(r => r.Status == ReservationStatus.CheckedIn)
            .SumAsync(r => (int?)(r.Adults + r.Children)) ?? 0;

        // ---- Rooms ----
        var roomsByStatus = await _db
            .Rooms.GroupBy(s => s.Status)
            .Select(g => new { Status = g.Key, Number = g.Count() })
            .ToListAsync();
        var totalRooms = roomsByStatus.Sum(s => s.Number);
        var inFunction = totalRooms - roomsByStatus.Where(s => s.Status == RoomStatus.OutOfOrder).Sum(s => s.Number);

        var occupiedTonight = await _db
            .Reservations.Where(r =>
                (r.Status == ReservationStatus.Confirmed || r.Status == ReservationStatus.CheckedIn)
                && r.ArrivalDate <= tonightUtc
                && r.DepartureDate > tonightUtc
            )
            .Select(r => r.RoomId)
            .Distinct()
            .CountAsync();

        // ---- Monthly overview (last 12 months, including the archive) ----
        var monthly = await _cache.GetOrCreateAsync(
            $"stats:monthly:{today:yyyyMMdd}",
            async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(2);
                return await CalculateMonthlyAsync(today);
            }
        );

        var thisMonth = monthly![^1];
        var lastMonth = monthly[^2];

        return Ok(
            new
            {
                today = today.ToString("yyyy-MM-dd"),
                arrivals,
                departures,
                guestsInHotel,
                rooms = new
                {
                    total = totalRooms,
                    inFunction,
                    free = roomsByStatus.Where(s => s.Status == RoomStatus.Available).Sum(s => s.Number),
                    occupied = roomsByStatus.Where(s => s.Status == RoomStatus.Occupied).Sum(s => s.Number),
                    reserved = roomsByStatus.Where(s => s.Status == RoomStatus.Reserved).Sum(s => s.Number),
                    cleaning = roomsByStatus.Where(s => s.Status == RoomStatus.Cleaning).Sum(s => s.Number),
                    outOfOrder = roomsByStatus.Where(s => s.Status == RoomStatus.OutOfOrder).Sum(s => s.Number),
                },
                occupancyTonight = inFunction > 0 ? Math.Round(100.0 * occupiedTonight / inFunction) : 0,
                occupiedTonight,
                revenueThisMonth = thisMonth.Revenue,
                revenueLastMonth = lastMonth.Revenue,
                nightsThisMonth = thisMonth.Nights,
                monthly,
            }
        );
    }

    public record MonthlyDataPoint(string Month, int Year, int Nights, int Guests, decimal Revenue, double Occupancy);

    private async Task<List<MonthlyDataPoint>> CalculateMonthlyAsync(DateTime today)
    {
        var start = new DateTime(today.Year, today.Month, 1).AddMonths(-11);
        var end = new DateTime(today.Year, today.Month, 1).AddMonths(1);
        var startUtc = HotelTime.StartOfDayUtc(start);
        var endUtc = HotelTime.StartOfDayUtc(end);

        var active = await _db
            .Reservations.AsNoTracking()
            .Where(r =>
                r.Status != ReservationStatus.Cancelled
                && r.Status != ReservationStatus.NoShow
                && r.ArrivalDate < endUtc
                && r.DepartureDate > startUtc
            )
            .Select(r => new NightSource(r.ArrivalDate, r.DepartureDate, r.TotalPrice, r.Adults + r.Children))
            .ToListAsync();

        var archived = await _db
            .ArchivedReservations.AsNoTracking()
            .Where(r =>
                r.Status != ReservationStatus.Cancelled
                && r.Status != ReservationStatus.NoShow
                && r.ArrivalDate < endUtc
                && r.DepartureDate > startUtc
            )
            .Select(r => new NightSource(r.ArrivalDate, r.DepartureDate, r.TotalPrice, r.TotalGuests))
            .ToListAsync();

        var roomCount = Math.Max(1, await _db.Rooms.CountAsync(s => s.Status != RoomStatus.OutOfOrder));

        var nights = new Dictionary<(int, int), int>();
        var guests = new Dictionary<(int, int), int>();
        var revenue = new Dictionary<(int, int), decimal>();

        foreach (var r in active.Concat(archived))
        {
            var from = HotelTime.LocalDate(r.Arrival);
            var doD = HotelTime.LocalDate(r.Departure);
            var totalNights = Math.Max(1, (doD - from).Days);
            var perNight = r.Price / totalNights;

            // Revenue and nights are counted in the months in which the nights were spent
            for (var d = from; d < doD; d = d.AddDays(1))
            {
                if (d < start || d >= end)
                    continue;
                var k = (d.Year, d.Month);
                nights[k] = nights.GetValueOrDefault(k) + 1;
                revenue[k] = revenue.GetValueOrDefault(k) + perNight;
            }

            if (from >= start && from < end)
            {
                var k = (from.Year, from.Month);
                guests[k] = guests.GetValueOrDefault(k) + r.Guests;
            }
        }

        var result = new List<MonthlyDataPoint>();
        for (var m = start; m < end; m = m.AddMonths(1))
        {
            var k = (m.Year, m.Month);
            var dana = DateTime.DaysInMonth(m.Year, m.Month);
            var n = nights.GetValueOrDefault(k);
            result.Add(
                new MonthlyDataPoint(
                    Months[m.Month - 1],
                    m.Year,
                    n,
                    guests.GetValueOrDefault(k),
                    Math.Round(revenue.GetValueOrDefault(k), 2),
                    Math.Round(100.0 * n / (roomCount * dana), 1)
                )
            );
        }

        return result;
    }
}
