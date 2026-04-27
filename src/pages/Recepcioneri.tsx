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
import { useRecepcioneri, useRecepcionerMutations } from "@/hooks/useRecepcioneri";
import { KreirajRecepcioneraDto, RecepcionerDto, TipPozicije, TipPozicijeValues } from "@/types/recepcioner.types";
import { cn } from "@/lib/utils";

type FormState = Partial<KreirajRecepcioneraDto> & { idRecepcionera?: number };

export default function Recepcioneri() {
  const { data: list = [], isLoading } = useRecepcioneri();
  const { create, update, remove, toggle } = useRecepcionerMutations();

  const [search, setSearch] = useState("");
  const [statusF, setStatusF] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>({});
  const [toDelete, setToDelete] = useState<RecepcionerDto | null>(null);

  const filtered = useMemo(() => list.filter((r) => {
    const q = search.toLowerCase();
    if (q && !`${r.ime} ${r.prezime} ${r.korisnickoIme}`.toLowerCase().includes(q)) return false;
    if (statusF === "aktivan" && !r.aktivan) return false;
    if (statusF === "neaktivan" && r.aktivan) return false;
    return true;
  }), [list, search, statusF]);

  const openNew = () => { setForm({ pozicija: "Recepcioner" }); setOpen(true); };
  const openEdit = (r: RecepcionerDto) => { setForm({ ...r }); setOpen(true); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.idRecepcionera) {
      update.mutate({ id: form.idRecepcionera, dto: form as any }, { onSuccess: () => setOpen(false) });
    } else {
      if (!form.ime || !form.prezime || !form.korisnickoIme || !form.lozinka) return;
      create.mutate(form as KreirajRecepcioneraDto, { onSuccess: () => setOpen(false) });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Recepcioneri</h1>
          <p className="text-sm text-muted-foreground">Osoblje i uloge u hotelu</p>
        </div>
        <Button onClick={openNew}><Plus className="mr-2 h-4 w-4" /> Novi recepcioner</Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Ukupno" value={list.length} icon={Users} />
        <StatCard label="Aktivni" value={list.filter((r) => r.aktivan).length} icon={UserCheck} accent="success" />
        <StatCard label="Neaktivni" value={list.filter((r) => !r.aktivan).length} icon={UserX} accent="destructive" />
        <StatCard label="Menadžeri" value={list.filter((r) => r.pozicija === "Menadzer" || r.pozicija === "Admin").length} icon={UserCheck} accent="primary" />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Pretraži po imenu ili korisničkom imenu" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={statusF} onValueChange={setStatusF}>
            <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Svi</SelectItem>
              <SelectItem value="aktivan">Aktivni</SelectItem>
              <SelectItem value="neaktivan">Neaktivni</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ime i prezime</TableHead>
                <TableHead>Korisničko ime</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Pozicija</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Učitavanje...</TableCell></TableRow>}
              {!isLoading && filtered.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Nema rezultata</TableCell></TableRow>}
              {filtered.map((r) => (
                <TableRow key={r.idRecepcionera}>
                  <TableCell className="font-medium">{r.ime} {r.prezime}</TableCell>
                  <TableCell className="text-muted-foreground">@{r.korisnickoIme}</TableCell>
                  <TableCell className="text-muted-foreground">{r.email || "—"}</TableCell>
                  <TableCell>{r.pozicija}</TableCell>
                  <TableCell>
                    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
                      r.aktivan ? "bg-success/10 text-success border-success/20" : "bg-muted text-muted-foreground")}>
                      {r.aktivan ? "Aktivan" : "Neaktivan"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(r)}><Pencil className="mr-2 h-4 w-4" /> Uredi</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toggle.mutate(r.idRecepcionera)}><Power className="mr-2 h-4 w-4" /> {r.aktivan ? "Deaktiviraj" : "Aktiviraj"}</DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => setToDelete(r)}><Trash2 className="mr-2 h-4 w-4" /> Obriši</DropdownMenuItem>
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
            <DialogTitle>{form.idRecepcionera ? "Uredi recepcionera" : "Novi recepcioner"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Ime *</Label><Input value={form.ime || ""} onChange={(e) => setForm({ ...form, ime: e.target.value })} required /></div>
              <div className="space-y-2"><Label>Prezime *</Label><Input value={form.prezime || ""} onChange={(e) => setForm({ ...form, prezime: e.target.value })} required /></div>
            </div>
            {!form.idRecepcionera && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Korisničko ime *</Label><Input value={form.korisnickoIme || ""} onChange={(e) => setForm({ ...form, korisnickoIme: e.target.value })} required /></div>
                <div className="space-y-2"><Label>Lozinka *</Label><Input type="password" value={form.lozinka || ""} onChange={(e) => setForm({ ...form, lozinka: e.target.value })} required /></div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="space-y-2"><Label>Telefon</Label><Input value={form.brojTelefona || ""} onChange={(e) => setForm({ ...form, brojTelefona: e.target.value })} /></div>
            </div>
            <div className="space-y-2">
              <Label>Pozicija</Label>
              <Select value={form.pozicija || "Recepcioner"} onValueChange={(v) => setForm({ ...form, pozicija: v as TipPozicije })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TipPozicijeValues.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Odustani</Button>
              <Button type="submit">{form.idRecepcionera ? "Sačuvaj" : "Kreiraj"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Obrisati recepcionera?</AlertDialogTitle></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Odustani</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { if (toDelete) remove.mutate(toDelete.idRecepcionera); setToDelete(null); }}>Obriši</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
