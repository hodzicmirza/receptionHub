using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Data;

public class ReceptionHubDbContext : DbContext
{
    public ReceptionHubDbContext(DbContextOptions<ReceptionHubDbContext> options)
        : base(options)
    {
    }

    public DbSet<Guest> Guests { get; set; }
    public DbSet<Receptionist> Receptionists { get; set; }
    public DbSet<Room> Rooms { get; set; }
    public DbSet<Reservation> Reservations { get; set; }
    public DbSet<ArchivedGuest> ArchivedGuests { get; set; }
    public DbSet<ArchivedReservation> ArchivedReservations { get; set; }
    public DbSet<ReservationGuest> ReservationGuests { get; set; }
    public DbSet<Log> Logs { get; set; }
    public DbSet<Notification> Notifications { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Enum conversions
        modelBuilder.Entity<Guest>()
            .Property(g => g.GuestType)
            .HasConversion<int>();

        modelBuilder.Entity<Receptionist>()
            .Property(r => r.Role)
            .HasConversion<int>();

        modelBuilder.Entity<Room>()
            .Property(s => s.RoomType)
            .HasConversion<int>();

        modelBuilder.Entity<Room>()
            .Property(s => s.Status)
            .HasConversion<int>();

        modelBuilder.Entity<Reservation>()
            .Property(r => r.BookingChannel)
            .HasConversion<int>();

        modelBuilder.Entity<Reservation>()
            .Property(r => r.Status)
            .HasConversion<int>();

        modelBuilder.Entity<ArchivedGuest>()
            .Property(ag => ag.GuestType)
            .HasConversion<int>();

        modelBuilder.Entity<ArchivedGuest>()
            .Property(ag => ag.ArchiveReason)
            .HasConversion<int>();

        modelBuilder.Entity<ArchivedReservation>()
            .Property(ar => ar.BookingChannel)
            .HasConversion<int>();

        modelBuilder.Entity<ArchivedReservation>()
            .Property(ar => ar.Status)
            .HasConversion<int>();

        modelBuilder.Entity<ArchivedReservation>()
            .Property(ar => ar.ArchiveReason)
            .HasConversion<int>();

        modelBuilder.Entity<Log>()
            .Property(l => l.Type)
            .HasConversion<int>();

        // Relations for ReservationGuest (many-to-many)
        modelBuilder.Entity<ReservationGuest>()
            .HasOne(rg => rg.Reservation)
            .WithMany(r => r.ReservationGuests)
            .HasForeignKey(rg => rg.ReservationId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<ReservationGuest>()
            .HasOne(rg => rg.Guest)
            .WithMany(g => g.GuestReservations)
            .HasForeignKey(rg => rg.GuestId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<ReservationGuest>()
            .HasIndex(rg => new { rg.ReservationId, rg.GuestId })
            .IsUnique();

        modelBuilder.Entity<ReservationGuest>()
            .HasIndex(rg => rg.GuestId);

        // Relations for Reservation
        modelBuilder.Entity<Reservation>()
            .HasOne(r => r.Room)
            .WithMany(s => s.Reservations)
            .HasForeignKey(r => r.RoomId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Reservation>()
            .HasOne(r => r.Receptionist)
            .WithMany(rc => rc.Reservations)
            .HasForeignKey(r => r.ReceptionistId)
            .OnDelete(DeleteBehavior.Restrict);

        // Relation for archived data
        modelBuilder.Entity<ArchivedGuest>()
            .HasOne<ArchivedReservation>()
            .WithMany()
            .HasForeignKey(ag => ag.ArchivedReservationId)
            .OnDelete(DeleteBehavior.SetNull);

        // Indexes
        modelBuilder.Entity<Guest>()
            .HasIndex(g => g.PhoneNumber)
            .HasDatabaseName("IX_Guest_PhoneNumber");

        modelBuilder.Entity<Guest>()
            .HasIndex(g => g.Email)
            .HasDatabaseName("IX_Guest_Email");

        modelBuilder.Entity<Receptionist>()
            .HasIndex(r => r.Username)
            .IsUnique()
            .HasDatabaseName("IX_Receptionist_Username");

        modelBuilder.Entity<Receptionist>()
            .HasIndex(r => r.Email)
            .IsUnique()
            .HasDatabaseName("IX_Receptionist_Email");

        modelBuilder.Entity<Room>()
            .HasIndex(s => s.RoomNumber)
            .IsUnique()
            .HasDatabaseName("IX_Room_RoomNumber");

        modelBuilder.Entity<Room>()
            .HasIndex(s => s.Status)
            .HasDatabaseName("IX_Room_Status");

        modelBuilder.Entity<Reservation>()
            .HasIndex(r => r.ReservationNumber)
            .IsUnique()
            .HasDatabaseName("IX_Reservation_ReservationNumber");

        modelBuilder.Entity<Reservation>()
            .HasIndex(r => new { r.ArrivalDate, r.DepartureDate })
            .HasDatabaseName("IX_Reservation_Dates");

        modelBuilder.Entity<Reservation>()
            .HasIndex(r => r.RoomId)
            .HasDatabaseName("IX_Reservation_RoomId");

        modelBuilder.Entity<Reservation>()
            .HasIndex(r => r.Status)
            .HasDatabaseName("IX_Reservation_Status");

        modelBuilder.Entity<ArchivedGuest>()
            .HasIndex(ag => ag.OriginalGuestId)
            .HasDatabaseName("IX_ArchivedGuest_OriginalId");

        modelBuilder.Entity<ArchivedGuest>()
            .HasIndex(ag => ag.ArchivedAt)
            .HasDatabaseName("IX_ArchivedGuest_ArchivedAt");

        modelBuilder.Entity<ArchivedReservation>()
            .HasIndex(ar => ar.OriginalReservationId)
            .HasDatabaseName("IX_ArchivedReservation_OriginalId");

        modelBuilder.Entity<ArchivedReservation>()
            .HasIndex(ar => ar.OriginalGuestId)
            .HasDatabaseName("IX_ArchivedReservation_OriginalGuestId");

        modelBuilder.Entity<ArchivedReservation>()
            .HasIndex(ar => ar.ArchivedAt)
            .HasDatabaseName("IX_ArchivedReservation_ArchivedAt");

        modelBuilder.Entity<Log>()
            .HasIndex(l => l.Time);

        modelBuilder.Entity<Log>()
            .HasIndex(l => l.Type);

        modelBuilder.Entity<Reservation>()
            .HasIndex(r => r.ExternalReservationNumber)
            .HasDatabaseName("IX_Reservation_ExternalNumber");

        modelBuilder.Entity<Notification>()
            .HasIndex(n => new { n.IsRead, n.CreatedAt })
            .HasDatabaseName("IX_Notification_IsRead_CreatedAt");

        modelBuilder.Entity<Guest>()
            .HasIndex(g => g.CreatedAt)
            .HasDatabaseName("IX_Guest_CreatedAt");

        // Default values
        modelBuilder.Entity<Guest>()
            .Property(g => g.IsVip)
            .HasDefaultValue(false);

        modelBuilder.Entity<Guest>()
            .Property(g => g.CreatedAt)
            .HasDefaultValueSql("CURRENT_TIMESTAMP");

        modelBuilder.Entity<Room>()
            .Property(s => s.HasTv)
            .HasDefaultValue(true);

        modelBuilder.Entity<Room>()
            .Property(s => s.HasAirConditioning)
            .HasDefaultValue(true);

        modelBuilder.Entity<Room>()
            .Property(s => s.HasWiFi)
            .HasDefaultValue(true);

        modelBuilder.Entity<Room>()
            .Property(s => s.Status)
            .HasDefaultValue(RoomStatus.Available);

        modelBuilder.Entity<Reservation>()
            .Property(r => r.Adults)
            .HasDefaultValue(1);

        modelBuilder.Entity<Reservation>()
            .Property(r => r.Children)
            .HasDefaultValue(0);

        modelBuilder.Entity<Reservation>()
            .Property(r => r.CreatedAt)
            .HasDefaultValueSql("CURRENT_TIMESTAMP");

        modelBuilder.Entity<Receptionist>()
            .Property(r => r.IsActive)
            .HasDefaultValue(true);

        modelBuilder.Entity<Receptionist>()
            .Property(r => r.AccountCreatedAt)
            .HasDefaultValueSql("CURRENT_TIMESTAMP");

        // Check constraints
        modelBuilder.Entity<Reservation>()
            .ToTable(t => t.HasCheckConstraint("CK_Reservation_Dates",
                "\"DepartureDate\" > \"ArrivalDate\""));

        modelBuilder.Entity<Room>()
            .ToTable(t => t.HasCheckConstraint("CK_Room_Price",
                "\"PricePerNightBam\" >= 0"));

        modelBuilder.Entity<Reservation>()
            .ToTable(t => t.HasCheckConstraint("CK_Reservation_Guests",
                "\"Adults\" + \"Children\" > 0"));
    }
}