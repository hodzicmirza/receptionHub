import { cn } from "@/lib/utils";
import { RoomStatus } from "@/types/dtos/room.dto";
import { ReservationStatus } from "@/types/dtos/reservation.dto";
import { tDynamic, useI18n } from "@/i18n";

export function RoomStatusBadge({ status }: { status: RoomStatus }) {
  useI18n();
  const map: Record<RoomStatus, string> = {
    [RoomStatus.Available]: "bg-success/10 text-success border-success/20",
    [RoomStatus.Occupied]: "bg-destructive/10 text-destructive border-destructive/20",
    [RoomStatus.Cleaning]: "bg-warning/15 text-warning border-warning/40",
    [RoomStatus.Reserved]: "bg-primary/10 text-primary border-primary/20",
    [RoomStatus.OutOfOrder]: "bg-muted text-muted-foreground border-border",
  };

  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", map[status] ?? "bg-muted text-muted-foreground border-border")}>
      {tDynamic(`statuses.room.${status}`, String(status))}
    </span>
  );
}

export function ReservationStatusBadge({ status, arrivalDate, departureDate }: { status: ReservationStatus, arrivalDate?: string, departureDate?: string }) {
  const { t } = useI18n();
  let isOngoing = false;
  if (arrivalDate && departureDate && (status === ReservationStatus.Confirmed || status === ReservationStatus.CheckedIn)) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const arrivalDay = new Date(arrivalDate);
    arrivalDay.setHours(0, 0, 0, 0);
    const departureDay = new Date(departureDate);
    // departureDay is 11:00 AM local time, as set by the backend
    
    if (today >= arrivalDay && today <= departureDay) {
      isOngoing = true;
    }
  }

  const map: Record<ReservationStatus, string> = {
    [ReservationStatus.Confirmed]: "bg-success/10 text-success border-success/20",
    [ReservationStatus.CheckedIn]: "bg-primary/10 text-primary border-primary/20",
    [ReservationStatus.CheckedOut]: "bg-muted text-muted-foreground border-border",
    [ReservationStatus.Cancelled]: "bg-destructive/10 text-destructive border-destructive/20",
    [ReservationStatus.NoShow]: "bg-destructive/10 text-destructive border-destructive/20",
  };

  const badgeClass = isOngoing 
    ? "bg-blue-500/10 text-blue-500 border-blue-500/20" 
    : (map[status] ?? "bg-muted text-muted-foreground border-border");
    
  const label = isOngoing ? t("statuses.inProgress") : tDynamic(`statuses.reservation.${status}`, String(status));

  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", badgeClass)}>
      {label}
    </span>
  );
}
