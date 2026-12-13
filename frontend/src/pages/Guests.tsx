import { useEffect, useState } from "react";
import { useAllGuests, useDeleteGuest } from "@/hooks/useGuests";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Search, Image as ImageIcon, Star, Trash2, Plus, FileText, CalendarPlus } from "lucide-react";
import { GuestType, GuestDto } from "@/types/dtos/guest.dto";
import { getStoredUser } from "@/services/authService";
import { GuestFormDialog } from "@/components/guests/GuestFormDialog";
import { Link } from "react-router-dom";
import api from "@/services/api";
import { toast } from "sonner";
import { useI18n } from "@/i18n";

export default function Guests() {
  const { t } = useI18n();
  const user = getStoredUser();
  const isAdmin = user?.role === "Admin";
  
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  // Debounce - do not send a request on every key press
  const [searchDebounced, setSearchDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSearchDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);
  const { data, isLoading } = useAllGuests(page, 50, searchDebounced || undefined);
  const [loadingDocument, setLoadingDocument] = useState<number | null>(null);

  // The document image is loaded only on request (the list used to send all scans - several MB)
  const showDocument = async (id: number) => {
    setLoadingDocument(id);
    try {
      const res = await api.get<{ documentImage: string }>(`/Guest/${id}/document`);
      setImageToShow(res.data.documentImage);
    } catch (e) {
      toast.error((e as Error).message || t("messages.errorDocument"));
    } finally {
      setLoadingDocument(null);
    }
  };
  const { mutate: deleteGuest, isPending: isDeleting } = useDeleteGuest();
  
  const [imageToShow, setImageToShow] = useState<string | null>(null);
  const [guestToDelete, setGuestToDelete] = useState<GuestDto | null>(null);
  const [openForm, setOpenForm] = useState(false);

  const guests = data?.data || [];

  const handleDownloadPdf = async () => {
    try {
      const response = await api.get(`/Guest/list-pdf`, { params: { search: searchDebounced || undefined }, responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${t("guests.fileList")}_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(t("guests.errorPdf"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("guests.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("guests.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="border-gold/50 hover:bg-gold/10" onClick={handleDownloadPdf}>
            <FileText className="mr-2 h-4 w-4 text-gold" /> {t("guests.pdfReport")}
          </Button>
          {isAdmin && (
            <Button onClick={() => setOpenForm(true)}>
              <Plus className="mr-2 h-4 w-4" /> {t("guests.newGuest")}
            </Button>
          )}
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input 
              placeholder={t("guests.search")} 
              className="pl-9" 
              value={search} 
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }} 
            />
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("guests.columns.firstName")}</TableHead>
                <TableHead>{t("guests.columns.contact")}</TableHead>
                <TableHead>{t("guests.columns.email")}</TableHead>
                <TableHead>{t("guests.columns.phone")}</TableHead>
                <TableHead>{t("guests.columns.vip")}</TableHead>
                <TableHead>{t("guests.columns.document")}</TableHead>
                <TableHead className="w-[120px] text-right">{t("common.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-4">{t("common.loading")}</TableCell>
                </TableRow>
              )}
              {!isLoading && guests.length === 0 && (
                <TableRow>
                  <TableCell colSpan={isAdmin ? 7 : 6} className="text-center py-4 text-muted-foreground">{t("guests.noGuests")}</TableCell>
                </TableRow>
              )}
              {guests.map((g) => (
                <TableRow key={g.guestId} className={g.isVip ? "border border-gold/60" : ""}>
                  <TableCell className="font-medium">
                    {g.guestType === GuestType.Company ? g.companyName : `${g.firstName ?? ""} ${g.lastName ?? ""}`.trim()}
                  </TableCell>
                  <TableCell>{g.guestType === GuestType.Company ? (g.contactPerson || "—") : "—"}</TableCell>
                  <TableCell>{g.email || "—"}</TableCell>
                  <TableCell>{g.phoneNumber || "—"}</TableCell>
                  <TableCell>
                    {g.isVip ? <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" /> : "—"}
                  </TableCell>
                  <TableCell>
                    {g.hasDocument ? (
                      <Button variant="outline" size="sm" disabled={loadingDocument === g.guestId} onClick={() => showDocument(g.guestId)}>
                        <ImageIcon className="mr-2 h-4 w-4" />
                        {loadingDocument === g.guestId ? t("common.loading") : t("guests.showScan")}
                      </Button>
                    ) : (
                      <span className="text-muted-foreground text-xs">{t("guests.noImage")}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end items-center gap-1">
                      <Button asChild variant="ghost" size="icon" className="text-primary hover:text-primary/90" title={t("guests.reservationForGuest")}>
                        <Link to={`/reservations/new?guestId=${g.guestId}`}>
                          <CalendarPlus className="h-4 w-4" />
                        </Link>
                      </Button>
                      {isAdmin && (
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive/90" onClick={() => setGuestToDelete(g)} title={t("guests.deleteGuest")}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {(data?.totalPages ?? 1) > 1 && (
          <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground">
            <span>{t("guests.pageTotal", { page, total: data?.totalPages, number: data?.total })}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t("common.previous")}</Button>
              <Button variant="outline" size="sm" disabled={page >= (data?.totalPages ?? 1)} onClick={() => setPage((p) => p + 1)}>{t("common.next")}</Button>
            </div>
          </div>
        )}
      </Card>

      <Dialog open={!!imageToShow} onOpenChange={(v) => !v && setImageToShow(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t("guests.scannedDocument")}</DialogTitle>
          </DialogHeader>
          <div className="flex justify-center p-4">
            {imageToShow && (imageToShow.startsWith("data:application/pdf") ? (
              <object data={imageToShow} type="application/pdf" className="h-[70vh] w-full rounded-md border">
                <p className="text-sm text-muted-foreground">{t("guests.pdfCannotDisplay")}</p>
              </object>
            ) : (
              <img 
                src={imageToShow} 
                alt={t("guests.document")} 
                className="max-h-[70vh] rounded-md object-contain border"
              />
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!guestToDelete} onOpenChange={(v) => !v && setGuestToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("guests.areYouSure")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("guests.deleteDescription", { firstName: (guestToDelete?.companyName || `${guestToDelete?.firstName ?? ""} ${guestToDelete?.lastName ?? ""}`).trim() })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction 
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90" 
              disabled={isDeleting}
              onClick={() => {
                if (guestToDelete) {
                  deleteGuest(guestToDelete.guestId, {
                    onSuccess: () => setGuestToDelete(null)
                  });
                }
              }}
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {isAdmin && <GuestFormDialog open={openForm} onOpenChange={setOpenForm} />}
    </div>
  );
}
