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
import { SobaStatusBadge } from "@/components/shared/StatusBadge";
import { SobaForm } from "@/components/sobe/SobaForm";
import { SobaDetaljiDialog } from "@/components/sobe/SobaDetaljiDialog";
import { useKreirajSobu, useAzurirajSobu, useObrisiSobu, usePromjeniStatusSobe, useSveSobe } from "@/hooks/useSobe";
import { SobaDto, StatusSobe, TipSobe } from "@/types/dtos/soba.dto";
import { useRezervacije } from "@/hooks/useRezervacije";
import { format } from "date-fns";
import { useSearchParams } from "react-router-dom";
import { useEffect } from "react";
import api from "@/services/api";
import { toast } from "sonner";
import { FileText } from "lucide-react";
import { formatDatum, formatNovac, tDinamicki, useI18n } from "@/i18n";

const STATUSI_SOBE = [1, 2, 3, 4, 5];
const TIPOVI_SOBE = [1, 2, 3, 4];

export default function Sobe() {
  const { t } = useI18n();
  const { data: sobe = [], isLoading } = useSveSobe();
  const [searchParams, setSearchParams] = useSearchParams();

  const { mutate: kreirajSobu, isPending: isCreating } = useKreirajSobu();
  const { mutate: azurirajSobu, isPending: isUpdating } = useAzurirajSobu();
  const { mutate: obrisiSobu, isPending: isDeleting } = useObrisiSobu();
  const { mutate: promjeniStatusSobe, isPending: isStatusChanging } = usePromjeniStatusSobe();

  const [search, setSearch] = useState("");
  const [statusF, setStatusF] = useState<string>("all");
  const [tipF, setTipF] = useState<string>("all");
  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState<SobaDto | null>(null);

  useEffect(() => {
    const otvoriId = searchParams.get("otvoriSobu");
    if (otvoriId && sobe.length > 0) {
      const soba = sobe.find(s => s.idSobe.toString() === otvoriId);
      if (soba) {
        setPregledRezervacijaSobe(soba);
      }
      searchParams.delete("otvoriSobu");
      setSearchParams(searchParams);
    }
  }, [searchParams, sobe, setSearchParams]);

  const [details, setDetails] = useState<SobaDto | null>(null);
  const [toDelete, setToDelete] = useState<SobaDto | null>(null);
  const [statusDialogData, setStatusDialogData] = useState<{soba: SobaDto, status: string} | null>(null);
  const [pregledRezervacijaSobe, setPregledRezervacijaSobe] = useState<SobaDto | null>(null);

  const { data: sveRezervacije = [] } = useRezervacije();
  
  const rezervacijeOveSobe = useMemo(() => {
    if (!pregledRezervacijaSobe) return [];
    return sveRezervacije
      .filter((r) => r.brojSobe === pregledRezervacijaSobe.brojSobe)
      .sort((a, b) => new Date(a.datumDolaska).getTime() - new Date(b.datumDolaska).getTime());
  }, [pregledRezervacijaSobe, sveRezervacije]);

  const filtered = useMemo(() => {
    const rez = sobe.filter((s) => {
      if (search && !s.brojSobe.toLowerCase().includes(search.toLowerCase())) return false;
      if (statusF !== "all" && s.status !== Number(statusF)) return false;
      if (tipF !== "all" && s.tipSobe !== Number(tipF)) return false;
      return true;
    });
    return rez.sort((a, b) => {
      const numA = parseInt(a.brojSobe) || 9999;
      const numB = parseInt(b.brojSobe) || 9999;
      return numA - numB;
    });
  }, [sobe, search, statusF, tipF]);

  const counts = useMemo(() => ({
    slobodne: sobe.filter((s) => s.status === StatusSobe.Slobodna).length,
    zauzete: sobe.filter((s) => s.status === StatusSobe.Zauzeta).length,
    rezervisane: sobe.filter((s) => s.status === StatusSobe.Rezervisana).length,
    ukupno: sobe.length,
  }), [sobe]);

  const handleDownloadStanjePdf = async () => {
    try {
      const response = await api.get(`/Soba/stanje-print-pdf`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${t("sobe.fajlSablon")}_${format(new Date(), 'yyyyMMdd')}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(t("sobe.greskaSablon"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("sobe.naslov")}</h1>
          <p className="text-sm text-muted-foreground">{t("sobe.podnaslov")}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="border-gold/50 hover:bg-gold/10" onClick={handleDownloadStanjePdf}>
            <FileText className="mr-2 h-4 w-4 text-gold" /> {t("sobe.sablonPrint")}
          </Button>
          <Button onClick={() => { setEditing(null); setOpenForm(true); }}>
            <Plus className="mr-2 h-4 w-4" /> {t("sobe.novaSoba")}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label={t("sobe.slobodne")} value={counts.slobodne} icon={BedDouble} accent="success" />
        <StatCard label={t("sobe.zauzete")} value={counts.zauzete} icon={HotelIcon} accent="destructive" />
        <StatCard label={t("sobe.rezervisane")} value={counts.rezervisane} icon={Sparkles} accent="primary" />
        <StatCard label={t("sobe.ukupno")} value={counts.ukupno} icon={HotelIcon} />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder={t("sobe.pretraga")} className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={statusF} onValueChange={setStatusF}>
            <SelectTrigger className="w-[170px]"><SelectValue placeholder={t("opste.status")} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("opste.sviStatusi")}</SelectItem>
              {STATUSI_SOBE.map((st) => (
                <SelectItem key={st} value={String(st)}>{tDinamicki(`statusi.soba.${st}`)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={tipF} onValueChange={setTipF}>
            <SelectTrigger className="w-[170px]"><SelectValue placeholder={t("sobe.tip")} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("sobe.sviTipovi")}</SelectItem>
              {TIPOVI_SOBE.map((tp) => (
                <SelectItem key={tp} value={String(tp)}>{tDinamicki(`statusi.tipSobe.${tp}`)}</SelectItem>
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
                <TableHead>{t("sobe.kolone.broj")}</TableHead>
                <TableHead>{t("sobe.kolone.tip")}</TableHead>
                <TableHead>{t("sobe.kolone.gostiju")}</TableHead>
                <TableHead>{t("sobe.kolone.kreveta")}</TableHead>
                <TableHead>{t("sobe.kolone.cijena")}</TableHead>
                <TableHead>{t("opste.status")}</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">{t("opste.ucitavanje")}</TableCell></TableRow>
              )}
              {!isLoading && filtered.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">{t("opste.nemaRezultata")}</TableCell></TableRow>
              )}
              {filtered.map((s) => (
                <TableRow 
                  key={s.idSobe} 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setPregledRezervacijaSobe(s)}
                >
                  <TableCell className="font-medium">{s.brojSobe}</TableCell>
                  <TableCell>{tDinamicki(`statusi.tipSobe.${s.tipSobe}`)}</TableCell>
                  <TableCell>{s.maksimalnoGostiju}</TableCell>
                  <TableCell>{s.brojKreveta}</TableCell>
                  <TableCell>{formatNovac(s.cijenaPoNociBAM)}</TableCell>
                  <TableCell><SobaStatusBadge status={s.status} /></TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setDetails(s)}><Eye className="mr-2 h-4 w-4" /> {t("opste.detalji")}</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setEditing(s); setOpenForm(true); }}><Pencil className="mr-2 h-4 w-4" /> {t("opste.uredi")}</DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setStatusDialogData({ soba: s, status: String(s.status) });
                          }}
                          disabled={isStatusChanging}
                        >
                          <Sparkles className="mr-2 h-4 w-4" /> {t("sobe.promijeniStatus")}
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => setToDelete(s)}>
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

      <SobaForm
        open={openForm}
        onOpenChange={setOpenForm}
        mode={editing ? "edit" : "create"}
        initial={editing || undefined}
        loading={isCreating || isUpdating}
        onSubmit={(dto) => {
          if (editing) {
            azurirajSobu({ id: editing.idSobe, dto }, { onSuccess: () => setOpenForm(false) });
          } else {
            kreirajSobu(dto as any, { onSuccess: () => setOpenForm(false) });
          }
        }}
      />
      <SobaDetaljiDialog soba={details} open={!!details} onOpenChange={(v) => !v && setDetails(null)} />

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("sobe.obrisatiSobu", { broj: toDelete?.brojSobe })}</AlertDialogTitle>
            <AlertDialogDescription>{t("sobe.nepovratno")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("opste.odustani")}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => {
              if (toDelete) obrisiSobu(toDelete.idSobe);
              setToDelete(null);
            }}>{t("opste.obrisi")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!statusDialogData} onOpenChange={(v) => !v && setStatusDialogData(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("sobe.statusSobe", { broj: statusDialogData?.soba.brojSobe })}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Select 
              value={statusDialogData?.status} 
              onValueChange={(val) => setStatusDialogData(prev => prev ? { ...prev, status: val } : null)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("sobe.odaberiStatus")} />
              </SelectTrigger>
              <SelectContent>
                {STATUSI_SOBE.map((st) => (
                  <SelectItem key={st} value={String(st)}>{tDinamicki(`statusi.soba.${st}`)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDialogData(null)}>{t("opste.odustani")}</Button>
            <Button 
              onClick={() => {
                if (statusDialogData) {
                  promjeniStatusSobe({
                    id: statusDialogData.soba.idSobe,
                    noviStatus: Number(statusDialogData.status) as StatusSobe
                  });
                  setStatusDialogData(null);
                }
              }}
              disabled={isStatusChanging}
            >
              {t("opste.sacuvaj")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!pregledRezervacijaSobe} onOpenChange={(v) => !v && setPregledRezervacijaSobe(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t("sobe.rezervacijeSobe", { broj: pregledRezervacijaSobe?.brojSobe })}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {rezervacijeOveSobe.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">{t("sobe.nemaRezervacija")}</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("rezervacije.kolone.gost")}</TableHead>
                    <TableHead>{t("rezervacije.kolone.dolazak")}</TableHead>
                    <TableHead>{t("rezervacije.kolone.odlazak")}</TableHead>
                    <TableHead>{t("opste.status")}</TableHead>
                    <TableHead className="text-right">{t("rezervacije.kolone.iznos")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rezervacijeOveSobe.map(rez => (
                    <TableRow key={rez.idRezervacije}>
                      <TableCell className="font-medium">{rez.imeGlavnogGosta || t("sobe.nijeDodijeljen")}</TableCell>
                      <TableCell>{formatDatum(rez.datumDolaska)}</TableCell>
                      <TableCell>{formatDatum(rez.datumOdlaska)}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border">
                          {tDinamicki(`statusi.rezervacija.${rez.status}`)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">{formatNovac(rez.ukupnaCijena)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setPregledRezervacijaSobe(null)}>{t("opste.zatvori")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
