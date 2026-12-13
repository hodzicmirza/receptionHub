import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil, Plus, Power, Search, Trash2, UserCheck, UserX, Users } from "lucide-react";
import { StatCard } from "@/components/shared/StatCard";
import { useSviRecepcioneri, useCreateRecepcionera, useAzurirajRecepcionera, useObrisiRecepcionera } from "@/hooks/useRecepcioneri";
import { KreirajRecepcioneraDto, RecepcionerDto, TipPozicije, TipPozicijeValues, normalizujPoziciju } from "@/types/dtos/recepcioner.dto";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";

type FormState = Partial<KreirajRecepcioneraDto> & { idRecepcionera?: number };

export default function Recepcioneri() {
  const { t } = useI18n();
  const pozicijaLabel = (p: TipPozicije) => (p === TipPozicije.Admin ? t("layout.pozicija.Admin") : t("layout.pozicija.Recepcioner"));
  const { data: list = [], isLoading } = useSviRecepcioneri();
  const { mutate: create, isPending: isCreating } = useCreateRecepcionera();
  const { mutate: update, isPending: isUpdating } = useAzurirajRecepcionera();
  const { mutate: remove, isPending: isDeleting } = useObrisiRecepcionera();

  const [search, setSearch] = useState("");
  const [statusF, setStatusF] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>({});
  const [toDelete, setToDelete] = useState<RecepcionerDto | null>(null);

  const toggleStatus = (id: number, currentStatus: boolean) => {
    update({ idRecepcionera: id, azuriraniRecepcioner: { aktivan: !currentStatus } });
  };

  const filtered = useMemo(() => list.filter((r) => {
    const q = search.toLowerCase();
    if (q && !`${r.ime} ${r.prezime} ${r.korisnickoIme}`.toLowerCase().includes(q)) return false;
    if (statusF === "aktivan" && !r.aktivan) return false;
    if (statusF === "neaktivan" && r.aktivan) return false;
    return true;
  }), [list, search, statusF]);

  const openNew = () => { setForm({ pozicija: TipPozicijeValues.Recepcioner }); setOpen(true); };
  const openEdit = (r: RecepcionerDto) => { setForm({ ...r, pozicija: normalizujPoziciju(r.pozicija) }); setOpen(true); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.idRecepcionera) {
      const { idRecepcionera, lozinka, korisnickoIme, ...dto } = form;
      update({ idRecepcionera, azuriraniRecepcioner: dto });
      setOpen(false);
    } else {
      if (!form.ime || !form.prezime || !form.korisnickoIme || !form.lozinka) return;
      create(form as KreirajRecepcioneraDto);
      setOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("osoblje.naslov")}</h1>
          <p className="text-sm text-muted-foreground">{t("osoblje.podnaslov")}</p>
        </div>
        <Button onClick={openNew}><Plus className="mr-2 h-4 w-4" /> {t("osoblje.novi")}</Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label={t("osoblje.ukupno")} value={list.length} icon={Users} />
        <StatCard label={t("osoblje.aktivni")} value={list.filter((r) => r.aktivan).length} icon={UserCheck} accent="success" />
        <StatCard label={t("osoblje.neaktivni")} value={list.filter((r) => !r.aktivan).length} icon={UserX} accent="destructive" />
        <StatCard label={t("osoblje.admini")} value={list.filter((r) => normalizujPoziciju(r.pozicija) === TipPozicije.Admin).length} icon={UserCheck} accent="primary" />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder={t("osoblje.pretraga")} className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={statusF} onValueChange={setStatusF}>
            <SelectTrigger className="w-[170px]"><SelectValue placeholder={t("opste.status")} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("opste.svi")}</SelectItem>
              <SelectItem value="aktivan">{t("osoblje.aktivni")}</SelectItem>
              <SelectItem value="neaktivan">{t("osoblje.neaktivni")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("osoblje.kolone.ime")}</TableHead>
                <TableHead>{t("osoblje.kolone.korisnickoIme")}</TableHead>
                <TableHead>{t("osoblje.kolone.email")}</TableHead>
                <TableHead>{t("osoblje.kolone.pozicija")}</TableHead>
                <TableHead>{t("opste.status")}</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">{t("opste.ucitavanje")}</TableCell></TableRow>}
              {!isLoading && filtered.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">{t("opste.nemaRezultata")}</TableCell></TableRow>}
              {filtered.map((r) => (
                <TableRow key={r.idRecepcionera}>
                  <TableCell className="font-medium">{r.ime} {r.prezime}</TableCell>
                  <TableCell className="text-muted-foreground">@{r.korisnickoIme}</TableCell>
                  <TableCell className="text-muted-foreground">{r.email || "—"}</TableCell>
                  <TableCell>{pozicijaLabel(normalizujPoziciju(r.pozicija))}</TableCell>
                  <TableCell>
                    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
                      r.aktivan ? "bg-success/10 text-success border-success/20" : "bg-muted text-muted-foreground border-border")}>
                      {r.aktivan ? t("osoblje.aktivan") : t("osoblje.neaktivan")}
                    </span>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(r)}><Pencil className="mr-2 h-4 w-4" /> {t("opste.uredi")}</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toggleStatus(r.idRecepcionera, r.aktivan)}>
                          <Power className="mr-2 h-4 w-4" /> {r.aktivan ? t("osoblje.deaktiviraj") : t("osoblje.aktiviraj")}
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => setToDelete(r)}>
                          <Trash2 className="mr-2 h-4 w-4" /> {t("opste.obrisi")}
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.idRecepcionera ? t("osoblje.urediNaslov") : t("osoblje.novi")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>{t("osoblje.ime")}</Label><Input value={form.ime || ""} onChange={(e) => setForm({ ...form, ime: e.target.value })} required /></div>
              <div className="space-y-2"><Label>{t("osoblje.prezime")}</Label><Input value={form.prezime || ""} onChange={(e) => setForm({ ...form, prezime: e.target.value })} required /></div>
            </div>
            {!form.idRecepcionera && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>{t("osoblje.korisnickoIme")}</Label><Input value={form.korisnickoIme || ""} onChange={(e) => setForm({ ...form, korisnickoIme: e.target.value })} required /></div>
                <div className="space-y-2"><Label>{t("osoblje.lozinka")}</Label><Input type="password" value={form.lozinka || ""} onChange={(e) => setForm({ ...form, lozinka: e.target.value })} required /></div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>{t("osoblje.email")}</Label><Input type="email" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="space-y-2"><Label>{t("osoblje.telefon")}</Label><Input value={form.brojTelefona || ""} onChange={(e) => setForm({ ...form, brojTelefona: e.target.value })} /></div>
            </div>
            <div className="space-y-2">
              <Label>{t("osoblje.pozicija")}</Label>
              <Select value={form.pozicija?.toString() || TipPozicijeValues.Recepcioner.toString()} onValueChange={(v) => setForm({ ...form, pozicija: parseInt(v) as TipPozicije })}>
                <SelectTrigger><SelectValue placeholder={t("osoblje.odaberiPoziciju")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={TipPozicijeValues.Recepcioner.toString()}>{t("layout.pozicija.Recepcioner")}</SelectItem>
                  <SelectItem value={TipPozicijeValues.Admin.toString()}>{t("layout.pozicija.Admin")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("opste.odustani")}</Button>
              <Button type="submit" disabled={isCreating || isUpdating}>
                {(isCreating || isUpdating) ? t("osoblje.cuvanje") : (form.idRecepcionera ? t("opste.sacuvaj") : t("osoblje.kreiraj"))}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("osoblje.obrisatiNaslov", { ime: `${toDelete?.ime ?? ""} ${toDelete?.prezime ?? ""}`.trim() })}</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("opste.odustani")}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { if (toDelete) remove(toDelete.idRecepcionera); setToDelete(null); }}>
              {t("opste.obrisi")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
