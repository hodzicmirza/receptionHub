import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RoomStatusBadge } from "@/components/shared/StatusBadge";
import { BedDouble, Users, Coins } from "lucide-react";
import { RoomDto } from "@/types/dtos/room.dto";
import { formatMoney, tDynamic, useI18n } from "@/i18n";

export function RoomDetailsDialog({ room, open, onOpenChange }: { room: RoomDto | null; open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t } = useI18n();
  if (!room) return null;

  const amenities: Array<[string, boolean]> = (
    ["hasTv", "hasWiFi", "hasAirConditioning", "hasMiniBar", "hasCityView", "hasDesk", "hasHairDryer", "hasIron", "hasBathroom", "hasShower"] as const
  ).map((k) => [tDynamic(`rooms.content.${k}`, k), !!room[k]]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            {t("rooms.room", { number: room.roomNumber })}
            <RoomStatusBadge status={room.status} />
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border p-3">
              <Users className="h-4 w-4 text-muted-foreground" />
              <p className="mt-1 text-xs text-muted-foreground">{t("rooms.columns.guests")}</p>
              <p className="font-semibold">{room.maxGuests}</p>
            </div>
            <div className="rounded-lg border p-3">
              <BedDouble className="h-4 w-4 text-muted-foreground" />
              <p className="mt-1 text-xs text-muted-foreground">{t("rooms.columns.beds")}</p>
              <p className="font-semibold">{room.bedCount}</p>
            </div>
            <div className="rounded-lg border p-3">
              <Coins className="h-4 w-4 text-muted-foreground" />
              <p className="mt-1 text-xs text-muted-foreground">{t("rooms.columns.price")}</p>
              <p className="font-semibold">{formatMoney(room.pricePerNightBam)}</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t("rooms.columns.type")}</p>
            <p>{tDynamic(`statuses.roomType.${room.roomType}`)}</p>
          </div>
          {room.description && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t("rooms.form.descriptionField")}</p>
              <p className="text-sm">{room.description}</p>
            </div>
          )}
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t("rooms.form.amenities")}</p>
            <div className="flex flex-wrap gap-2">
              {amenities.filter(([, v]) => v).map(([k]) => (
                <span key={k} className="rounded-full border bg-muted px-2.5 py-1 text-xs">{k}</span>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
