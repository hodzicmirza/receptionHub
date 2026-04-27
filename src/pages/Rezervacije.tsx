import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Calendar, Eye, MoreHorizontal, Plus, Search, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { RezervacijaStatusBadge } from "@/components/shared/StatusBadge";
import { useRezervacije, useRezervacijeMutations } from "@/hooks/useRezervacije";
import { NacinRezervacijeLabel, RezervacijaDto, StatusRezervacije, StatusRezervacijeLabel } from "@/types/rezervacija.types";
import { StatCard } from "@/components/shared/StatCard";

export default function Rezervacije() {
  const { data: list = [], isLoading } = useRezervacije();
  const { updateStatus } = useRezervacijeMutations();
  const [search, setSearch] = useState("");
  const [statusF, setStatusF] = useState("all");
  const [details, setDetails] = useState<RezervacijaDto | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const filtered = useMemo(() => list.filter((r) => {
    const q = search.toLowerCase();
    if (q && !`${r.brojRezervacije} ${r.brojSobe} ${r.imeGlavnogGosta}`.toLowerCase().includes(q)) return false;
    if (statusF !== "all" && r.status !== Number(statusF)) return false;
    return true;
  }), [list, search, statusF]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Rezervacije</h1>
          <p className="text-sm text-muted-foreground">Pregled i upravljanje rezervacijama</p>
        </div>
        <Button asChild><Link to="/rezervacije/nova"><Plus className="mr-2 h-4 w-4" /> Nova rezervacija</Link></Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Ukupno" value={list.length} icon={Calendar} />
        <StatCard label="Potvrđene" value={list.filter((r) => r.status === StatusRezervacije.Potvrdjena).length} icon={Calendar} accent="success" />
        <StatCard label="Na čekanju" value={list.filter((r) => r.status === StatusRezervacije.NaCekanju).length} icon={Calendar} accent="warning" />
        <StatCard label="Otkazane" value={list.filter((r) => r.status === StatusRezervacije.Otkazana).length} icon={XCircle} accent="destructive" />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Broj rezervacije, soba ili gost..." className="pl-9" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <Select value={statusF} onValueChange={(v) => { setStatusF(v); setPage(1); }}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Svi statusi</SelectItem>
              {Object.entries(StatusRezervacijeLabel).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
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
                <TableHead>Gost</TableHead>
                <TableHead>Soba</TableHead>
                <TableHead>Dolazak</TableHead>
                <TableHead>Odlazak</TableHead>
                <TableHead>Noći</TableHead>
                <TableHead>Iznos</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground">Učitavanje...</TableCell></TableRow>}
              {!isLoading && paginated.length === 0 && <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground">Nema rezultata</TableCell></TableRow>}
              {paginated.map((r) => (
                <TableRow key={r.idRezervacije}>
                  <TableCell className="font-medium">{r.brojRezervacije}</TableCell>
                  <TableCell>{r.imeGlavnogGosta || "—"}</TableCell>
                  <TableCell>{r.brojSobe}</TableCell>
                  <TableCell>{r.datumDolaska}</TableCell>
                  <TableCell>{r.datumOdlaska}</TableCell>
                  <TableCell>{r.brojNocenja}</TableCell>
                  <TableCell>{r.ukupnaCijena.toFixed(2)} BAM</TableCell>
                  <TableCell><RezervacijaStatusBadge status={r.status} /></TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setDetails(r)}><Eye className="mr-2 h-4 w-4" /> Detalji</DropdownMenuItem>
                        {r.status !== StatusRezervacije.Otkazana && (
                          <DropdownMenuItem className="text-destructive" onClick={() => updateStatus.mutate({ id: r.idRezervacije, status: StatusRezervacije.Otkazana })}>
                            <XCircle className="mr-2 h-4 w-4" /> Otkaži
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
          <span>Stranica {page} od {pages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prethodna</Button>
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Sljedeća</Button>
          </div>
        </div>
      </Card>

      <Dialog open={!!details} onOpenChange={(v) => !v && setDetails(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">{details?.brojRezervacije}{details && <RezervacijaStatusBadge status={details.status} />}</DialogTitle>
          </DialogHeader>
          {details && (
            <div className="space-y-3 text-sm">
              <Row k="Gost" v={details.imeGlavnogGosta || "—"} />
              <Row k="Soba" v={details.brojSobe || "—"} />
              <Row k="Dolazak" v={details.datumDolaska} />
              <Row k="Odlazak" v={details.datumOdlaska} />
              <Row k="Noćenja" v={String(details.brojNocenja)} />
              <Row k="Gostiju" v={`${details.brojOdraslih} odraslih, ${details.brojDjece} djece`} />
              <Row k="Cijena / noć" v={`${details.cijenaPoNoci} BAM`} />
              <Row k="Popust" v={`${details.popust || 0}%`} />
              <Row k="Ukupno" v={`${details.ukupnaCijena.toFixed(2)} BAM`} />
              <Row k="Način" v={NacinRezervacijeLabel[details.nacinRezervacije]} />
              <Row k="Recepcioner" v={details.imeRecepcionera || "—"} />
            </div>
          )}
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
