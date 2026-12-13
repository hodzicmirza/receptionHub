import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Calendar, Eye, MoreHorizontal, Plus, Search, XCircle, FileText, RefreshCw, LogIn, LogOut, UserX } from "lucide-react";
import { Link } from "react-router-dom";
import { ReservationStatusBadge } from "@/components/shared/StatusBadge";
import { useReservations, useCancelReservation, useCheckInGuest, useCheckOutGuest, useChangeReservationStatus } from "@/hooks/useReservations";
import { useAllRooms } from "@/hooks/useRooms";
import { ReservationSummaryDto, ReservationStatus } from "@/types/dtos/reservation.dto";
import api from "@/services/api";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/StatCard";
import { formatDate, formatMoney, tDynamic, useI18n } from "@/i18n";

const RESERVATION_STATUSES = [
  ReservationStatus.Confirmed,
  ReservationStatus.CheckedIn,
  ReservationStatus.CheckedOut,
  ReservationStatus.Cancelled,
  ReservationStatus.NoShow,
];

export default function Reservations() {
  const { t } = useI18n();
  const statusLabel = (s: ReservationStatus) => tDynamic(`statuses.reservation.${s}`, String(s));
  const { data: list = [], isLoading, refetch, isRefetching } = useReservations();
  const { mutate: cancelReservation, isPending: isCancelling } = useCancelReservation();
  const { mutate: checkIn, isPending: isCheckIn } = useCheckInGuest();
  const { mutate: checkOut, isPending: isCheckOut } = useCheckOutGuest();
  const { mutate: changeStatus } = useChangeReservationStatus();
  const actionInProgress = isCancelling || isCheckIn || isCheckOut;

  const { data: roomsListUnsorted = [] } = useAllRooms();
  const roomsList = useMemo(() => {
    return [...roomsListUnsorted].sort((a, b) => {
      const numA = parseInt(a.roomNumber) || 9999;
      const numB = parseInt(b.roomNumber) || 9999;
      return numA - numB;
    });
  }, [roomsListUnsorted]);

  const occupiedRooms = useMemo(() => {
    return roomsList.filter(s => s.status === 2 || s.status === 3);
  }, [roomsList]);

  const roomsTop = roomsList.slice(0, Math.ceil(roomsList.length / 2));
  const roomsBottom = roomsList.slice(Math.ceil(roomsList.length / 2));

  const getRoomColor = (status: number) => {
    switch(status) {
      case 1: return "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"; 
      case 2: return "bg-red-500/15 border-red-500/30 text-red-700 dark:text-red-400"; 
      case 3: return "bg-blue-500/15 border-blue-500/30 text-blue-700 dark:text-blue-400"; 
      case 4: return "bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-400"; 
      default: return "bg-slate-500/15 border-slate-500/30 text-slate-700 dark:text-slate-400";
    }
  };

  const [mapModalRoom, setMapModalRoom] = useState<string | null>(null);

  // Note: getRoomMapColor is defined further down, where `filtered` is available


  const [search, setSearch] = useState("");
  const [statusF, setStatusF] = useState("all");
  const [details, setDetails] = useState<ReservationSummaryDto | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [reportFrom, setReportFrom] = useState("");
  const [reportTo, setReportTo] = useState("");
  const [reportStatus, setReportStatus] = useState<string>("all");
  const [appliedFilters, setAppliedFilters] = useState({ from: "", to: "", status: "all" });
  const [isSearched, setIsSearched] = useState(false);

  const applyFilters = () => {
    setAppliedFilters({ from: reportFrom, to: reportTo, status: reportStatus });
    setPage(1);
    setIsSearched(true);
  };

  const setFastSelect = (type: 'today' | 'week' | 'month') => {
    const today = new Date();
    let from = new Date();
    let doD = new Date();

    if (type === 'today') {
      // already today
    } else if (type === 'week') {
      const day = today.getDay();
      const diff = today.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
      from = new Date(today.setDate(diff));
      doD = new Date(from);
      doD.setDate(doD.getDate() + 6);
    } else if (type === 'month') {
      from = new Date(today.getFullYear(), today.getMonth(), 1);
      doD = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    }
    
    setReportFrom(from.toISOString().split('T')[0]);
    setReportTo(doD.toISOString().split('T')[0]);
    setIsSearched(false);
  };

  const handleDownloadReportPdf = async () => {
    try {
      let query = "";
      if (reportFrom) query += `?od=${reportFrom}`;
      if (reportTo) query += (query ? "&" : "?") + `do=${reportTo}`;
      if (reportStatus !== "all") query += (query ? "&" : "?") + `status=${reportStatus}`;

      const response = await api.get(`/Reservation/report-pdf${query}`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${t("reservations.fileReport")}_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(t("reservations.errorReport"));
    }
  };

  const filtered = useMemo(() => {
    let result = list.filter((r) => {
      const q = search.toLowerCase();
      if (q && !`${r.reservationNumber} ${r.roomNumber} ${r.mainGuestName}`.toLowerCase().includes(q)) return false;
      if (statusF !== "all" && r.status !== Number(statusF)) return false;

      if (appliedFilters.from) {
        if (new Date(r.arrivalDate) < new Date(appliedFilters.from)) return false;
      }
      if (appliedFilters.to) {
        if (new Date(r.departureDate) > new Date(appliedFilters.to)) return false;
      }
      if (appliedFilters.status !== "all" && r.status !== Number(appliedFilters.status)) return false;

      return true;
    });

    // Order: in the hotel (checked in) -> upcoming confirmed (nearest arrival first) -> the rest (newest first)
    const priority = (st: ReservationStatus) =>
      st === ReservationStatus.CheckedIn ? 0 : st === ReservationStatus.Confirmed ? 1 : 2;
    result = result.sort((a, b) => {
      const pa = priority(a.status), pb = priority(b.status);
      if (pa !== pb) return pa - pb;
      const dateA = new Date(a.arrivalDate).getTime();
      const dateB = new Date(b.arrivalDate).getTime();
      return pa === 2 ? dateB - dateA : dateA - dateB;
    });
    return result;
  }, [list, search, statusF, appliedFilters]);

  // Map color = the ACTUAL current room status (it used to be red for any reservation, even a cancelled one)
  const getRoomMapColor = (roomNumber: string) => {
    const room = roomsList.find((s) => s.roomNumber === roomNumber);
    return `${getRoomColor(room?.status ?? 0)} cursor-pointer hover:brightness-110`;
  };

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));

  const handleCancel = (id: number) => {
    const reason = prompt(t("reservations.cancellationReason"), t("reservations.reasonDefault"));
    if (reason === null) return;
    cancelReservation({ id, reason: reason.trim() || t("reservations.reasonReceptionist") });
  };

  const todayIso = new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD in local time
  const canCheckIn = (r: ReservationSummaryDto) =>
    r.status === ReservationStatus.Confirmed && new Date(r.arrivalDate).toLocaleDateString("sv-SE") <= todayIso;

  const handleDownloadPdf = async (id: number, number: string) => {
    try {
      const response = await api.get(`/Reservation/${id}/invoice-pdf`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${t("reservations.fileInvoice")}_${number}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(t("reservations.errorInvoice"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("reservations.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("reservations.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => refetch()} variant="outline" size="icon" disabled={isRefetching}>
            <RefreshCw className={`h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
          </Button>
          <Button asChild><Link to="/reservations/new"><Plus className="mr-2 h-4 w-4" /> {t("layout.nav.newReservation")}</Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label={t("reservations.total")} value={list.length} icon={Calendar} />
        <StatCard label={t("reservations.confirmed")} value={list.filter((r) => r.status === ReservationStatus.Confirmed).length} icon={Calendar} accent="success" />
        <StatCard label={t("reservations.checkedIn")} value={list.filter((r) => r.status === ReservationStatus.CheckedIn).length} icon={Calendar} accent="warning" />
        <StatCard label={t("reservations.cancelled")} value={list.filter((r) => r.status === ReservationStatus.Cancelled).length} icon={XCircle} accent="destructive" />
      </div>

      <Card className="p-6 bg-gradient-subtle border-gold/20 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-primary">{t("reservations.reportTitle")}</h2>
            <p className="text-sm text-muted-foreground">{t("reservations.reportDescription")}</p>
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap items-end gap-3 mt-4 md:mt-0 xl:justify-end">
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setFastSelect('today')}>{t("reservations.today")}</Button>
              <Button variant="outline" size="sm" onClick={() => setFastSelect('week')}>{t("reservations.thisWeek")}</Button>
              <Button variant="outline" size="sm" onClick={() => setFastSelect('month')}>{t("reservations.thisMonth")}</Button>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t("reservations.fromDate")}</label>
              <Input type="date" value={reportFrom} onChange={(e) => { setReportFrom(e.target.value); setIsSearched(false); }} className="w-[140px]" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t("reservations.toDate")}</label>
              <Input type="date" value={reportTo} onChange={(e) => { setReportTo(e.target.value); setIsSearched(false); }} className="w-[140px]" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t("common.status")}</label>
              <Select value={reportStatus} onValueChange={(v) => { setReportStatus(v); setIsSearched(false); }}>
                <SelectTrigger className="w-[140px]"><SelectValue placeholder={t("common.status")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("common.allStatuses")}</SelectItem>
                  {RESERVATION_STATUSES.map((s) => (
                    <SelectItem key={s} value={String(s)}>{statusLabel(s)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button variant="default" onClick={applyFilters}>
                <Search className="mr-2 h-4 w-4" /> {t("common.search")}
              </Button>
              <Button variant="outline" className="border-gold/50 hover:bg-gold/10" onClick={handleDownloadReportPdf} disabled={!isSearched}>
                <FileText className="mr-2 h-4 w-4 text-gold" /> {t("reservations.downloadPdf")}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* VISUAL ROOM OCCUPANCY MAP (CORRIDOR) */}
      <Card className="p-6 bg-card border-border/50 shadow-sm overflow-hidden">
        <div className="mb-4">
          <h2 className="text-lg font-semibold tracking-tight">{t("reservations.mapTitle")}</h2>
          <p className="text-sm text-muted-foreground">{t("reservations.mapDescription")}</p>
        </div>
        
        <div className="w-full overflow-x-auto pb-2">
          <div className="min-w-[700px] flex flex-col gap-4">
            
            {/* TOP ROW */}
            <div className="flex justify-between gap-3">
              {roomsTop.map(room => (
                <div 
                  key={room.roomId} 
                  onClick={() => setMapModalRoom(room.roomNumber)}
                  className={`flex-1 flex flex-col items-center justify-center p-3 rounded-lg border shadow-sm transition-colors ${getRoomMapColor(room.roomNumber)}`}
                >
                  <span className="text-lg font-bold">{room.roomNumber}</span>
                </div>
              ))}
            </div>

            {/* CORRIDOR */}
            <div className="h-10 w-full bg-secondary/40 rounded-md border-y border-dashed border-muted-foreground/30 flex items-center justify-center relative">
               <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #000 0, #000 2px, transparent 2px, transparent 8px)' }}></div>
               <span className="tracking-[1em] text-muted-foreground font-semibold uppercase text-xs z-10">{t("reservations.corridor")}</span>
            </div>

            {/* BOTTOM ROW */}
            <div className="flex justify-between gap-3">
              {roomsBottom.map(room => (
                <div 
                  key={room.roomId} 
                  onClick={() => setMapModalRoom(room.roomNumber)}
                  className={`flex-1 flex flex-col items-center justify-center p-3 rounded-lg border shadow-sm transition-colors ${getRoomMapColor(room.roomNumber)}`}
                >
                  <span className="text-lg font-bold">{room.roomNumber}</span>
                </div>
              ))}
            </div>

          </div>
        </div>
        
        {/* LEGEND */}
        <div className="flex flex-wrap gap-4 mt-6 justify-center text-xs font-medium text-muted-foreground">
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-emerald-500/50"></div> {t("statuses.roomShort.1")}</div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-red-500/50"></div> {t("statuses.roomShort.2")}</div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-blue-500/50"></div> {t("statuses.roomShort.3")}</div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-amber-500/50"></div> {t("statuses.roomShort.4")}</div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-slate-500/50"></div> {t("statuses.roomShort.5")}</div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("reservations.searchPlaceholder")}
              className="pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <Select value={statusF} onValueChange={(v) => { setStatusF(v); setPage(1); }}>
            <SelectTrigger className="w-[180px]"><SelectValue placeholder={t("common.status")} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.allStatuses")}</SelectItem>
              {RESERVATION_STATUSES.map((s) => (
                <SelectItem key={s} value={String(s)}>{statusLabel(s)}</SelectItem>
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
                <TableHead>{t("reservations.columns.number")}</TableHead>
                <TableHead>{t("reservations.columns.guest")}</TableHead>
                <TableHead>{t("reservations.columns.room")}</TableHead>
                <TableHead>{t("reservations.columns.arrival")}</TableHead>
                <TableHead>{t("reservations.columns.departure")}</TableHead>
                <TableHead>{t("reservations.columns.night")}</TableHead>
                <TableHead>{t("reservations.columns.amount")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground">{t("common.loading")}</TableCell>
                </TableRow>
              )}
              {!isLoading && paginated.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground">{t("common.noResults")}</TableCell>
                </TableRow>
              )}
              {paginated.map((r) => (
                <TableRow 
                  key={r.reservationId}
                  className={r.bookingChannel === 4 ? "bg-blue-50/50 dark:bg-blue-950/20" : ""}
                >
                  <TableCell className="whitespace-nowrap font-medium">
                    <div className="flex flex-col gap-1">
                      <span>{r.reservationNumber}</span>
                      {r.bookingChannel === 4 && (
                        <span className="inline-flex items-center rounded-sm bg-[#003580] px-1.5 py-0.5 text-[10px] font-medium text-white max-w-fit">
                          Booking.com
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{r.mainGuestName || "—"}</TableCell>
                  <TableCell>{r.roomNumber || "—"}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(r.arrivalDate)}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(r.departureDate)}</TableCell>
                  <TableCell className="whitespace-nowrap">{r.nights}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatMoney(r.totalPrice)}</TableCell>
                  <TableCell><ReservationStatusBadge status={r.status} arrivalDate={r.arrivalDate} departureDate={r.departureDate} /></TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" disabled={actionInProgress}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setDetails(r)}>
                          <Eye className="mr-2 h-4 w-4" /> {t("common.details")}
                        </DropdownMenuItem>
                        {canCheckIn(r) && (
                          <DropdownMenuItem className="text-emerald-600 dark:text-emerald-400" onClick={() => checkIn(r.reservationId)}>
                            <LogIn className="mr-2 h-4 w-4" /> {t("reservations.checkIn")}
                          </DropdownMenuItem>
                        )}
                        {r.status === ReservationStatus.CheckedIn && (
                          <DropdownMenuItem className="text-amber-600 dark:text-amber-400" onClick={() => checkOut(r.reservationId)}>
                            <LogOut className="mr-2 h-4 w-4" /> {t("reservations.checkOut")}
                          </DropdownMenuItem>
                        )}
                        {canCheckIn(r) && (
                          <DropdownMenuItem
                            onClick={() => confirm(t("reservations.confirmNoShow")) && changeStatus({ id: r.reservationId, status: ReservationStatus.NoShow })}
                          >
                            <UserX className="mr-2 h-4 w-4" /> {t("reservations.noShow")}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem asChild>
                          <Link to={`/reservations/new?repeatId=${r.reservationId}`}>
                            <Calendar className="mr-2 h-4 w-4" /> {t("reservations.repeat")}
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDownloadPdf(r.reservationId, r.reservationNumber)}>
                          <FileText className="mr-2 h-4 w-4" /> {t("reservations.downloadInvoice")}
                        </DropdownMenuItem>
                        {r.status === ReservationStatus.Confirmed && (
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => handleCancel(r.reservationId)}
                          >
                            <XCircle className="mr-2 h-4 w-4" /> {t("reservations.cancel")}
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground">
          <span>{t("reservations.pageTotal", { page: page, total: pages, number: filtered.length })}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t("common.previous")}</Button>
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>{t("common.next")}</Button>
          </div>
        </div>
      </Card>

      <Dialog open={!!details} onOpenChange={(v) => !v && setDetails(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {details?.reservationNumber}
              {details && <ReservationStatusBadge status={details.status} />}
            </DialogTitle>
          </DialogHeader>
          {details && (
            <div className="space-y-3 text-sm">
              <Row k={t("reservations.columns.guest")} v={details.mainGuestName || "—"} />
              <Row k={t("reservations.columns.room")} v={details.roomNumber || "—"} />
              <Row k={t("reservations.columns.arrival")} v={formatDate(details.arrivalDate)} />
              <Row k={t("reservations.columns.departure")} v={formatDate(details.departureDate)} />
              <Row k={t("reservations.nights")} v={String(details.nights)} />
              <Row k={t("reservations.totalGuests")} v={String(details.totalGuests)} />
              <Row k={t("reservations.amountTotal")} v={formatMoney(details.totalPrice)} />
              <Row k={t("common.status")} v={statusLabel(details.status) || "—"} />
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={!!mapModalRoom} onOpenChange={(v) => !v && setMapModalRoom(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{t("reservations.mapModal", { number: mapModalRoom })}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
            {filtered.filter(r => r.roomNumber === mapModalRoom).length === 0 && (
              <div className="py-6 text-center text-muted-foreground border border-dashed rounded-md">
                <p>{t("reservations.roomAvailable")}</p>
              </div>
            )}
            {filtered.filter(r => r.roomNumber === mapModalRoom).map(r => (
              <div key={r.reservationId} className="p-3 border rounded-md bg-muted/20">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-semibold">{r.mainGuestName || "—"}</span>
                  <ReservationStatusBadge status={r.status} />
                </div>
                <div className="grid grid-cols-2 text-sm text-muted-foreground gap-1">
                  <div>{t("reservations.arrivalX", { date: formatDate(r.arrivalDate) })}</div>
                  <div>{t("reservations.departureX", { date: formatDate(r.departureDate) })}</div>
                  <div>{t("reservations.nightsX", { number: r.nights })}</div>
                  <div>{t("reservations.amountX", { amount: formatMoney(r.totalPrice) })}</div>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between border-b pb-2 last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium">{v}</span>
    </div>
  );
}
