import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { BedDouble, Eye, Hotel as HotelIcon, MoreHorizontal, Pencil, Plus, Search, Sparkles, Trash2 } from "lucide-react";
import { StatCard } from "@/components/shared/StatCard";
import { SobaStatusBadge } from "@/components/shared/StatusBadge";
import { SobaForm } from "@/components/sobe/SobaForm";
import { SobaDetaljiDialog } from "@/components/sobe/SobaDetaljiDialog";
import { useSobaMutations, useSobe } from "@/hooks/useSobe";
import { Soba, StatusSobe, TipSobe, TipSobeLabel } from "@/types/soba.types";

export default function Sobe() {
  const { data: sobe = [], isLoading } = useSobe();
  const { create, update, remove, updateStatus } = useSobaMutations();

  const [search, setSearch] = useState("");
  const [statusF, setStatusF] = useState<string>("all");
  const [tipF, setTipF] = useState<string>("all");
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState<Soba | null>(null);
  const [details, setDetails] = useState<Soba | null>(null);
  const [toDelete, setToDelete] = useState<Soba | null>(null);

  const filtered = useMemo(() => {
    return sobe.filter((s) => {
      if (search && !s.brojSobe.toLowerCase().includes(search.toLowerCase())) return false;
      if (statusF !== "all" && s.status !== Number(statusF)) return false;
      if (tipF !== "all" && s.tipSobe !== Number(tipF)) return false;
      return true;
    });
  }, [sobe, search, statusF, tipF]);

  const counts = useMemo(() => ({
    slobodne: sobe.filter((s) => s.status === StatusSobe.Slobodna).length,
    zauzete: sobe.filter((s) => s.status === StatusSobe.Zauzeta).length,
    rezervisane: sobe.filter((s) => s.status === StatusSobe.Rezervisana).length,
    ukupno: sobe.length,
  }), [sobe]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Sobe</h1>
          <p className="text-sm text-muted-foreground">Upravljanje inventarom soba i statusima</p>
        </div>
        <Button onClick={() => { setEditing(null); setOpenForm(true); }}>
          <Plus className="mr-2 h-4 w-4" /> Nova soba
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Slobodne" value={counts.slobodne} icon={BedDouble} accent="success" />
        <StatCard label="Zauzete" value={counts.zauzete} icon={HotelIcon} accent="destructive" />
        <StatCard label="Rezervisane" value={counts.rezervisane} icon={Sparkles} accent="primary" />
        <StatCard label="Ukupno" value={counts.ukupno} icon={HotelIcon} />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Pretraži broj sobe..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={statusF} onValueChange={setStatusF}>
            <SelectTrigger className="w-[170px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Svi statusi</SelectItem>
              <SelectItem value="0">Slobodna</SelectItem>
              <SelectItem value="1">Zauzeta</SelectItem>
              <SelectItem value="2">Čišćenje</SelectItem>
              <SelectItem value="3">Rezervisana</SelectItem>
              <SelectItem value="4">Van funkcije</SelectItem>
            </SelectContent>
          </Select>
          <Select value={tipF} onValueChange={setTipF}>
            <SelectTrigger className="w-[170px]"><SelectValue placeholder="Tip" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Svi tipovi</SelectItem>
              {Object.entries(TipSobeLabel).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Broj</TableHead>
                <TableHead>Tip</TableHead>
                <TableHead>Gostiju</TableHead>
                <TableHead>Kreveta</TableHead>
                <TableHead>Cijena</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Učitavanje...</TableCell></TableRow>
              )}
              {!isLoading && filtered.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Nema rezultata</TableCell></TableRow>
              )}
              {filtered.map((s) => (
                <TableRow key={s.idSobe}>
                  <TableCell className="font-medium">{s.brojSobe}</TableCell>
                  <TableCell>{TipSobeLabel[s.tipSobe as TipSobe]}</TableCell>
                  <TableCell>{s.maksimalnoGostiju}</TableCell>
                  <TableCell>{s.brojKreveta}</TableCell>
                  <TableCell>{s.cijenaPoNociBAM} BAM</TableCell>
                  <TableCell><SobaStatusBadge status={s.status} /></TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setDetails(s)}><Eye className="mr-2 h-4 w-4" /> Detalji</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setEditing(s); setOpenForm(true); }}><Pencil className="mr-2 h-4 w-4" /> Uredi</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => updateStatus.mutate({ id: s.idSobe, status: s.status === StatusSobe.Slobodna ? StatusSobe.Ciscenje : StatusSobe.Slobodna })}>
                          <Sparkles className="mr-2 h-4 w-4" /> Promijeni status
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => setToDelete(s)}>
                          <Trash2 className="mr-2 h-4 w-4" /> Obriši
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

      <SobaForm
        open={openForm}
        onOpenChange={setOpenForm}
        mode={editing ? "edit" : "create"}
        initial={editing || undefined}
        loading={create.isPending || update.isPending}
        onSubmit={(dto) => {
          if (editing) update.mutate({ id: editing.idSobe, dto }, { onSuccess: () => setOpenForm(false) });
          else create.mutate(dto as any, { onSuccess: () => setOpenForm(false) });
        }}
      />
      <SobaDetaljiDialog soba={details} open={!!details} onOpenChange={(v) => !v && setDetails(null)} />

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Obrisati sobu {toDelete?.brojSobe}?</AlertDialogTitle>
            <AlertDialogDescription>Ova akcija je nepovratna.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Odustani</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => {
              if (toDelete) remove.mutate(toDelete.idSobe);
              setToDelete(null);
            }}>Obriši</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
