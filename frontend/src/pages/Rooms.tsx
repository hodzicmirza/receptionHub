import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { BedDouble, Eye, Hotel as HotelIcon, MoreHorizontal, Pencil, Plus, Search, Sparkles, Trash2, Calendar } from "lucide-react";
import { StatCard } from "@/components/shared/StatCard";
import { RoomStatusBadge } from "@/components/shared/StatusBadge";
import { RoomForm } from "@/components/rooms/RoomForm";
import { RoomDetailsDialog } from "@/components/rooms/RoomDetailsDialog";
import { useCreateRoom, useUpdateRoom, useDeleteRoom, useChangeRoomStatus, useAllRooms } from "@/hooks/useRooms";
import { RoomDto, RoomStatus, RoomType } from "@/types/dtos/room.dto";
import { useReservations } from "@/hooks/useReservations";
import { format } from "date-fns";
import { useSearchParams } from "react-router-dom";
import { useEffect } from "react";
import api from "@/services/api";
import { toast } from "sonner";
import { FileText } from "lucide-react";
import { formatDate, formatMoney, tDynamic, useI18n } from "@/i18n";

const ROOM_STATUSES = [1, 2, 3, 4, 5];
const ROOM_TYPES = [1, 2, 3, 4];

export default function Rooms() {
  const { t } = useI18n();
  const { data: rooms = [], isLoading } = useAllRooms();
  const [searchParams, setSearchParams] = useSearchParams();

  const { mutate: createRoom, isPending: isCreating } = useCreateRoom();
  const { mutate: updateRoom, isPending: isUpdating } = useUpdateRoom();
  const { mutate: deleteRoom, isPending: isDeleting } = useDeleteRoom();
  const { mutate: changeRoomStatus, isPending: isStatusChanging } = useChangeRoomStatus();

  const [search, setSearch] = useState("");
  const [statusF, setStatusF] = useState<string>("all");
  const [tipF, setTipF] = useState<string>("all");
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState<RoomDto | null>(null);

  useEffect(() => {
    const openId = searchParams.get("openRoom");
    if (openId && rooms.length > 0) {
      const room = rooms.find(s => s.roomId.toString() === openId);
      if (room) {
        setRoomReservationsView(room);
      }
      searchParams.delete("openRoom");
      setSearchParams(searchParams);
    }
  }, [searchParams, rooms, setSearchParams]);

  const [details, setDetails] = useState<RoomDto | null>(null);
  const [toDelete, setToDelete] = useState<RoomDto | null>(null);
  const [statusDialogData, setStatusDialogData] = useState<{room: RoomDto, status: string} | null>(null);
  const [roomReservationsView, setRoomReservationsView] = useState<RoomDto | null>(null);

  const { data: allReservations = [] } = useReservations();
  
  const thisRoomReservations = useMemo(() => {
    if (!roomReservationsView) return [];
    return allReservations
      .filter((r) => r.roomNumber === roomReservationsView.roomNumber)
      .sort((a, b) => new Date(a.arrivalDate).getTime() - new Date(b.arrivalDate).getTime());
  }, [roomReservationsView, allReservations]);

  const filtered = useMemo(() => {
    const res = rooms.filter((s) => {
      if (search && !s.roomNumber.toLowerCase().includes(search.toLowerCase())) return false;
      if (statusF !== "all" && s.status !== Number(statusF)) return false;
      if (tipF !== "all" && s.roomType !== Number(tipF)) return false;
      return true;
    });
    return res.sort((a, b) => {
      const numA = parseInt(a.roomNumber) || 9999;
      const numB = parseInt(b.roomNumber) || 9999;
      return numA - numB;
    });
  }, [rooms, search, statusF, tipF]);

  const counts = useMemo(() => ({
    free: rooms.filter((s) => s.status === RoomStatus.Available).length,
    occupied: rooms.filter((s) => s.status === RoomStatus.Occupied).length,
    reserved: rooms.filter((s) => s.status === RoomStatus.Reserved).length,
    total: rooms.length,
  }), [rooms]);

  const handleDownloadStatusPdf = async () => {
    try {
      const response = await api.get(`/Room/status-sheet-pdf`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${t("rooms.fileSheet")}_${format(new Date(), 'yyyyMMdd')}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(t("rooms.errorSheet"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("rooms.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("rooms.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="border-gold/50 hover:bg-gold/10" onClick={handleDownloadStatusPdf}>
            <FileText className="mr-2 h-4 w-4 text-gold" /> {t("rooms.sheetPrint")}
          </Button>
          <Button onClick={() => { setEditing(null); setOpenForm(true); }}>
            <Plus className="mr-2 h-4 w-4" /> {t("rooms.newRoom")}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label={t("rooms.free")} value={counts.free} icon={BedDouble} accent="success" />
        <StatCard label={t("rooms.occupied")} value={counts.occupied} icon={HotelIcon} accent="destructive" />
        <StatCard label={t("rooms.reserved")} value={counts.reserved} icon={Sparkles} accent="primary" />
        <StatCard label={t("rooms.total")} value={counts.total} icon={HotelIcon} />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder={t("rooms.search")} className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={statusF} onValueChange={setStatusF}>
            <SelectTrigger className="w-[170px]"><SelectValue placeholder={t("common.status")} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.allStatuses")}</SelectItem>
              {ROOM_STATUSES.map((st) => (
                <SelectItem key={st} value={String(st)}>{tDynamic(`statuses.room.${st}`)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={tipF} onValueChange={setTipF}>
            <SelectTrigger className="w-[170px]"><SelectValue placeholder={t("rooms.type")} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("rooms.allTypes")}</SelectItem>
              {ROOM_TYPES.map((tp) => (
                <SelectItem key={tp} value={String(tp)}>{tDynamic(`statuses.roomType.${tp}`)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("rooms.columns.number")}</TableHead>
                <TableHead>{t("rooms.columns.type")}</TableHead>
                <TableHead>{t("rooms.columns.guests")}</TableHead>
                <TableHead>{t("rooms.columns.beds")}</TableHead>
                <TableHead>{t("rooms.columns.price")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">{t("common.loading")}</TableCell></TableRow>
              )}
              {!isLoading && filtered.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">{t("common.noResults")}</TableCell></TableRow>
              )}
              {filtered.map((s) => (
                <TableRow 
                  key={s.roomId} 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setRoomReservationsView(s)}
                >
                  <TableCell className="font-medium">{s.roomNumber}</TableCell>
                  <TableCell>{tDynamic(`statuses.roomType.${s.roomType}`)}</TableCell>
                  <TableCell>{s.maxGuests}</TableCell>
                  <TableCell>{s.bedCount}</TableCell>
                  <TableCell>{formatMoney(s.pricePerNightBam)}</TableCell>
                  <TableCell><RoomStatusBadge status={s.status} /></TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setDetails(s)}><Eye className="mr-2 h-4 w-4" /> {t("common.details")}</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setEditing(s); setOpenForm(true); }}><Pencil className="mr-2 h-4 w-4" /> {t("common.edit")}</DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setStatusDialogData({ room: s, status: String(s.status) });
                          }}
                          disabled={isStatusChanging}
                        >
                          <Sparkles className="mr-2 h-4 w-4" /> {t("rooms.changeStatus")}
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => setToDelete(s)}>
                          <Trash2 className="mr-2 h-4 w-4" /> {t("common.delete")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <RoomForm
        open={openForm}
        onOpenChange={setOpenForm}
        mode={editing ? "edit" : "create"}
        initial={editing || undefined}
        loading={isCreating || isUpdating}
        onSubmit={(dto) => {
          if (editing) {
            updateRoom({ id: editing.roomId, dto }, { onSuccess: () => setOpenForm(false) });
          } else {
            createRoom(dto as any, { onSuccess: () => setOpenForm(false) });
          }
        }}
      />
      <RoomDetailsDialog room={details} open={!!details} onOpenChange={(v) => !v && setDetails(null)} />

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("rooms.deleteRoom", { number: toDelete?.roomNumber })}</AlertDialogTitle>
            <AlertDialogDescription>{t("rooms.irreversible")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => {
              if (toDelete) deleteRoom(toDelete.roomId);
              setToDelete(null);
            }}>{t("common.delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!statusDialogData} onOpenChange={(v) => !v && setStatusDialogData(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("rooms.roomStatus", { number: statusDialogData?.room.roomNumber })}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Select 
              value={statusDialogData?.status} 
              onValueChange={(val) => setStatusDialogData(prev => prev ? { ...prev, status: val } : null)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("rooms.chooseStatus")} />
              </SelectTrigger>
              <SelectContent>
                {ROOM_STATUSES.map((st) => (
                  <SelectItem key={st} value={String(st)}>{tDynamic(`statuses.room.${st}`)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDialogData(null)}>{t("common.cancel")}</Button>
            <Button 
              onClick={() => {
                if (statusDialogData) {
                  changeRoomStatus({
                    id: statusDialogData.room.roomId,
                    newStatus: Number(statusDialogData.status) as RoomStatus
                  });
                  setStatusDialogData(null);
                }
              }}
              disabled={isStatusChanging}
            >
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!roomReservationsView} onOpenChange={(v) => !v && setRoomReservationsView(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t("rooms.roomReservations", { number: roomReservationsView?.roomNumber })}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {thisRoomReservations.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">{t("rooms.noReservations")}</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("reservations.columns.guest")}</TableHead>
                    <TableHead>{t("reservations.columns.arrival")}</TableHead>
                    <TableHead>{t("reservations.columns.departure")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead className="text-right">{t("reservations.columns.amount")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {thisRoomReservations.map(res => (
                    <TableRow key={res.reservationId}>
                      <TableCell className="font-medium">{res.mainGuestName || t("rooms.notAssigned")}</TableCell>
                      <TableCell>{formatDate(res.arrivalDate)}</TableCell>
                      <TableCell>{formatDate(res.departureDate)}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border">
                          {tDynamic(`statuses.reservation.${res.status}`)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">{formatMoney(res.totalPrice)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setRoomReservationsView(null)}>{t("common.close")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
