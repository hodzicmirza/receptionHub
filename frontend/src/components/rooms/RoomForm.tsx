import { useState } from "react";
import { UpdateRoomDto, CreateRoomDto, RoomDto, RoomStatus, RoomType } from "@/types/dtos/room.dto";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";
import { tDynamic, useI18n } from "@/i18n";

const ROOM_TYPES = [1, 2, 3, 4];
const ROOM_STATUSES = [1, 2, 3, 4, 5];

type Mode = "create" | "edit";

export function RoomForm({
  open,
  onOpenChange,
  mode,
  initial,
  onSubmit,
  loading,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  mode: Mode;
  initial?: RoomDto;
  onSubmit: (dto: CreateRoomDto | UpdateRoomDto) => void;
  loading?: boolean;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState<Partial<RoomDto>>(
    initial || {
      roomNumber: "",
      roomType: RoomType.Single,
      maxGuests: 2,
      bedCount: 1,
      pricePerNightBam: 100,
      status: RoomStatus.Available,
      hasTv: true,
      hasWiFi: true,
      hasAirConditioning: true,
      hasBathroom: true,
      hasShower: true,
    }
  );

  const setValue = <K extends keyof RoomDto>(k: K, v: RoomDto[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.roomNumber) return;
    onSubmit(form as CreateRoomDto);
  };

  const amenities: Array<[keyof RoomDto, string]> = (
    ["hasTv", "hasWiFi", "hasAirConditioning", "hasMiniBar", "hasCityView", "hasDesk", "hasHairDryer", "hasIron", "hasBathroom", "hasShower"] as const
  ).map((k) => [k, tDynamic(`rooms.content.${k}`, k)]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? t("rooms.newRoom") : t("rooms.form.editTitle", { number: initial?.roomNumber })}</DialogTitle>
          <DialogDescription>{t("rooms.form.description")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>{t("rooms.form.roomNumber")}</Label>
              <Input value={form.roomNumber || ""} onChange={(e) => setValue("roomNumber", e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>{t("rooms.form.roomType")}</Label>
              <Select value={String(form.roomType)} onValueChange={(v) => setValue("roomType", Number(v) as RoomType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROOM_TYPES.map((tp) => (
                    <SelectItem key={tp} value={String(tp)}>{tDynamic(`statuses.roomType.${tp}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("rooms.form.price")}</Label>
              <Input type="number" min={0} value={form.pricePerNightBam || 0} onChange={(e) => setValue("pricePerNightBam", Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>{t("rooms.form.maxGuests")}</Label>
              <Input type="number" min={1} value={form.maxGuests || 1} onChange={(e) => setValue("maxGuests", Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>{t("rooms.form.bedCount")}</Label>
              <Input type="number" min={1} value={form.bedCount || 1} onChange={(e) => setValue("bedCount", Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>{t("common.status")}</Label>
              <Select value={String(form.status ?? RoomStatus.Available)} onValueChange={(v) => setValue("status", Number(v) as RoomStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROOM_STATUSES.map((st) => (
                    <SelectItem key={st} value={String(st)}>{tDynamic(`statuses.roomShort.${st}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t("rooms.form.shortDescription")}</Label>
            <Input value={form.shortDescription || ""} onChange={(e) => setValue("shortDescription", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>{t("rooms.form.descriptionField")}</Label>
            <Textarea rows={3} value={form.description || ""} onChange={(e) => setValue("description", e.target.value)} />
          </div>

          <div>
            <Label className="mb-3 block">{t("rooms.form.amenities")}</Label>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {amenities.map(([k, label]) => (
                <label key={String(k)} className="flex items-center justify-between rounded-md border bg-card px-3 py-2">
                  <span className="text-sm">{label}</span>
                  <Switch checked={!!form[k]} onCheckedChange={(v) => setValue(k as any, v as any)} />
                </label>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === "create" ? t("rooms.form.create") : t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
