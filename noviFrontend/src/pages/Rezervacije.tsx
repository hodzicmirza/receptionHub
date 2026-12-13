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
import { RezervacijaStatusBadge } from "@/components/shared/StatusBadge";
import { useRezervacije, useOtkaziRezervaciju, usePrijaviGosta, useOdjaviGosta, usePromijeniStatusRezervacije } from "@/hooks/useRezervacije";
import { useSveSobe } from "@/hooks/useSobe";
import { KratkiPregledRezervacijeDto, StatusRezervacije } from "@/types/dtos/rezervacija.dto";
import api from "@/services/api";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/StatCard";
import { formatDatum, formatNovac, tDinamicki, useI18n } from "@/i18n";

const STATUSI_REZERVACIJE = [
  StatusRezervacije.Potvrdjena,
  StatusRezervacije.Prijavljena,
  StatusRezervacije.Odjavljena,
  StatusRezervacije.Otkazana,
  StatusRezervacije.NijeSePojavio,
];

export default function Rezervacije() {
  const { t } = useI18n();
  const statusLabel = (s: StatusRezervacije) => tDinamicki(`statusi.rezervacija.${s}`, String(s));
  const { data: list = [], isLoading, refetch, isRefetching } = useRezervacije();
  const { mutate: otkaziRezervaciju, isPending: isOtkazivanje } = useOtkaziRezervaciju();
  const { mutate: prijavi, isPending: isPrijava } = usePrijaviGosta();
  const { mutate: odjavi, isPending: isOdjava } = useOdjaviGosta();
  const { mutate: promijeniStatus } = usePromijeniStatusRezervacije();
  const akcijaUToku = isOtkazivanje || isPrijava || isOdjava;

  const { data: sobeListUnsorted = [] } = useSveSobe();
  const sobeList = useMemo(() => {
    return [...sobeListUnsorted].sort((a, b) => {
      const numA = parseInt(a.brojSobe) || 9999;
      const numB = parseInt(b.brojSobe) || 9999;
      return numA - numB;
    });
  }, [sobeListUnsorted]);

  const zauzeteSobe = useMemo(() => {
    return sobeList.filter(s => s.status === 2 || s.status === 3);
  }, [sobeList]);

  const sobeTop = sobeList.slice(0, Math.ceil(sobeList.length / 2));
  const sobeBottom = sobeList.slice(Math.ceil(sobeList.length / 2));

  const getSobaColor = (status: number) => {
    switch(status) {
      case 1: return "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"; 
      case 2: return "bg-red-500/15 border-red-500/30 text-red-700 dark:text-red-400"; 
      case 3: return "bg-blue-500/15 border-blue-500/30 text-blue-700 dark:text-blue-400"; 
      case 4: return "bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-400"; 
      default: return "bg-slate-500/15 border-slate-500/30 text-slate-700 dark:text-slate-400";
    }
  };

  const [mapModalSoba, setMapModalSoba] = useState<string | null>(null);

  // Note: we'll define dobijBojuSobeSaMape further down where `filtered` is available


  const [search, setSearch] = useState("");
  const [statusF, setStatusF] = useState("all");
  const [details, setDetails] = useState<KratkiPregledRezervacijeDto | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [izvjestajOd, setIzvjestajOd] = useState("");
  const [izvjestajDo, setIzvjestajDo] = useState("");
  const [izvjestajStatus, setIzvjestajStatus] = useState<string>("all");
  const [primijenjeniFilteri, setPrimijenjeniFilteri] = useState({ od: "", do: "", status: "all" });
  const [isSearched, setIsSearched] = useState(false);

  const primijeniFiltere = () => {
    setPrimijenjeniFilteri({ od: izvjestajOd, do: izvjestajDo, status: izvjestajStatus });
    setPage(1);
    setIsSearched(true);
  };

  const setFastSelect = (type: 'danas' | 'sedmica' | 'mjesec') => {
    const today = new Date();
    let od = new Date();
    let doD = new Date();

    if (type === 'danas') {
      // already today
    } else if (type === 'sedmica') {
      const day = today.getDay();
      const diff = today.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
      od = new Date(today.setDate(diff));
      doD = new Date(od);
      doD.setDate(doD.getDate() + 6);
    } else if (type === 'mjesec') {
      od = new Date(today.getFullYear(), today.getMonth(), 1);
      doD = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    }
    
    setIzvjestajOd(od.toISOString().split('T')[0]);
    setIzvjestajDo(doD.toISOString().split('T')[0]);
    setIsSearched(false);
  };

  const handleDownloadIzvjestajPdf = async () => {
    try {
      let query = "";
      if (izvjestajOd) query += `?od=${izvjestajOd}`;
      if (izvjestajDo) query += (query ? "&" : "?") + `do=${izvjestajDo}`;
      if (izvjestajStatus !== "all") query += (query ? "&" : "?") + `status=${izvjestajStatus}`;

      const response = await api.get(`/Rezervacija/pdf-izvjestaj${query}`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${t("rezervacije.fajlIzvjestaj")}_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(t("rezervacije.greskaIzvjestaj"));
    }
  };

  const filtered = useMemo(() => {
    let result = list.filter((r) => {
      const q = search.toLowerCase();
      if (q && !`${r.brojRezervacije} ${r.brojSobe} ${r.imeGlavnogGosta}`.toLowerCase().includes(q)) return false;
      if (statusF !== "all" && r.status !== Number(statusF)) return false;

      if (primijenjeniFilteri.od) {
        if (new Date(r.datumDolaska) < new Date(primijenjeniFilteri.od)) return false;
      }
      if (primijenjeniFilteri.do) {
        if (new Date(r.datumOdlaska) > new Date(primijenjeniFilteri.do)) return false;
      }
      if (primijenjeniFilteri.status !== "all" && r.status !== Number(primijenjeniFilteri.status)) return false;

      return true;
    });

    // Redoslijed: u hotelu (prijavljeni) -> nadolazeće potvrđene (najbliži dolazak prvi) -> ostalo (najnovije prvo)
    const prioritet = (st: StatusRezervacije) =>
      st === StatusRezervacije.Prijavljena ? 0 : st === StatusRezervacije.Potvrdjena ? 1 : 2;
    result = result.sort((a, b) => {
      const pa = prioritet(a.status), pb = prioritet(b.status);
      if (pa !== pb) return pa - pb;
      const dateA = new Date(a.datumDolaska).getTime();
      const dateB = new Date(b.datumDolaska).getTime();
      return pa === 2 ? dateB - dateA : dateA - dateB;
    });
    return result;
  }, [list, search, statusF, primijenjeniFilteri]);

  // Boja na mapi = STVARNI trenutni status sobe (ranije je bila crvena čim postoji bilo koja rezervacija, i otkazana)
  const dobijBojuSobeSaMape = (brojSobe: string) => {
    const soba = sobeList.find((s) => s.brojSobe === brojSobe);
    return `${getSobaColor(soba?.status ?? 0)} cursor-pointer hover:brightness-110`;
  };

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));

  const handleOtkazi = (id: number) => {
    const razlog = prompt(t("rezervacije.razlogOtkazivanja"), t("rezervacije.razlogPodrazumijevani"));
    if (razlog === null) return;
    otkaziRezervaciju({ id, razlog: razlog.trim() || t("rezervacije.razlogRecepcioner") });
  };

  const danasIso = new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD po lokalnom vremenu
  const mozePrijava = (r: KratkiPregledRezervacijeDto) =>
    r.status === StatusRezervacije.Potvrdjena && new Date(r.datumDolaska).toLocaleDateString("sv-SE") <= danasIso;

  const handleDownloadPdf = async (id: number, broj: string) => {
    try {
      const response = await api.get(`/Rezervacija/${id}/faktura-pdf`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${t("rezervacije.fajlFaktura")}_${broj}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(t("rezervacije.greskaFaktura"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("rezervacije.naslov")}</h1>
          <p className="text-sm text-muted-foreground">{t("rezervacije.podnaslov")}</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => refetch()} variant="outline" size="icon" disabled={isRefetching}>
            <RefreshCw className={`h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
          </Button>
          <Button asChild><Link to="/rezervacije/nova"><Plus className="mr-2 h-4 w-4" /> {t("layout.nav.novaRezervacija")}</Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label={t("rezervacije.ukupno")} value={list.length} icon={Calendar} />
        <StatCard label={t("rezervacije.potvrdjene")} value={list.filter((r) => r.status === StatusRezervacije.Potvrdjena).length} icon={Calendar} accent="success" />
        <StatCard label={t("rezervacije.prijavljene")} value={list.filter((r) => r.status === StatusRezervacije.Prijavljena).length} icon={Calendar} accent="warning" />
        <StatCard label={t("rezervacije.otkazane")} value={list.filter((r) => r.status === StatusRezervacije.Otkazana).length} icon={XCircle} accent="destructive" />
      </div>

      <Card className="p-6 bg-gradient-subtle border-gold/20 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-primary">{t("rezervacije.izvjestajNaslov")}</h2>
            <p className="text-sm text-muted-foreground">{t("rezervacije.izvjestajOpis")}</p>
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap items-end gap-3 mt-4 md:mt-0 xl:justify-end">
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setFastSelect('danas')}>{t("rezervacije.danas")}</Button>
              <Button variant="outline" size="sm" onClick={() => setFastSelect('sedmica')}>{t("rezervacije.oveSedmice")}</Button>
              <Button variant="outline" size="sm" onClick={() => setFastSelect('mjesec')}>{t("rezervacije.ovogMjeseca")}</Button>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t("rezervacije.odDatuma")}</label>
              <Input type="date" value={izvjestajOd} onChange={(e) => { setIzvjestajOd(e.target.value); setIsSearched(false); }} className="w-[140px]" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t("rezervacije.doDatuma")}</label>
              <Input type="date" value={izvjestajDo} onChange={(e) => { setIzvjestajDo(e.target.value); setIsSearched(false); }} className="w-[140px]" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t("opste.status")}</label>
              <Select value={izvjestajStatus} onValueChange={(v) => { setIzvjestajStatus(v); setIsSearched(false); }}>
                <SelectTrigger className="w-[140px]"><SelectValue placeholder={t("opste.status")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("opste.sviStatusi")}</SelectItem>
                  {STATUSI_REZERVACIJE.map((s) => (
                    <SelectItem key={s} value={String(s)}>{statusLabel(s)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button variant="default" onClick={primijeniFiltere}>
                <Search className="mr-2 h-4 w-4" /> {t("opste.pretrazi")}
              </Button>
              <Button variant="outline" className="border-gold/50 hover:bg-gold/10" onClick={handleDownloadIzvjestajPdf} disabled={!isSearched}>
                <FileText className="mr-2 h-4 w-4 text-gold" /> {t("rezervacije.preuzmiPdf")}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* VIZUELNI PRIKAZ ZAUZETOSTI SOBA (HODNIK) */}
      <Card className="p-6 bg-card border-border/50 shadow-sm overflow-hidden">
        <div className="mb-4">
          <h2 className="text-lg font-semibold tracking-tight">{t("rezervacije.mapaNaslov")}</h2>
          <p className="text-sm text-muted-foreground">{t("rezervacije.mapaOpis")}</p>
        </div>
        
        <div className="w-full overflow-x-auto pb-2">
          <div className="min-w-[700px] flex flex-col gap-4">
            
            {/* GORNJI RED */}
            <div className="flex justify-between gap-3">
              {sobeTop.map(soba => (
                <div 
                  key={soba.idSobe} 
                  onClick={() => setMapModalSoba(soba.brojSobe)}
                  className={`flex-1 flex flex-col items-center justify-center p-3 rounded-lg border shadow-sm transition-colors ${dobijBojuSobeSaMape(soba.brojSobe)}`}
                >
                  <span className="text-lg font-bold">{soba.brojSobe}</span>
                </div>
              ))}
            </div>

            {/* HODNIK */}
            <div className="h-10 w-full bg-secondary/40 rounded-md border-y border-dashed border-muted-foreground/30 flex items-center justify-center relative">
               <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #000 0, #000 2px, transparent 2px, transparent 8px)' }}></div>
               <span className="tracking-[1em] text-muted-foreground font-semibold uppercase text-xs z-10">{t("rezervacije.hodnik")}</span>
            </div>

            {/* DONJI RED */}
            <div className="flex justify-between gap-3">
              {sobeBottom.map(soba => (
                <div 
                  key={soba.idSobe} 
                  onClick={() => setMapModalSoba(soba.brojSobe)}
                  className={`flex-1 flex flex-col items-center justify-center p-3 rounded-lg border shadow-sm transition-colors ${dobijBojuSobeSaMape(soba.brojSobe)}`}
                >
                  <span className="text-lg font-bold">{soba.brojSobe}</span>
                </div>
              ))}
            </div>

          </div>
        </div>
        
        {/* LEGENDA */}
        <div className="flex flex-wrap gap-4 mt-6 justify-center text-xs font-medium text-muted-foreground">
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-emerald-500/50"></div> {t("statusi.sobaKratko.1")}</div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-red-500/50"></div> {t("statusi.sobaKratko.2")}</div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-blue-500/50"></div> {t("statusi.sobaKratko.3")}</div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-amber-500/50"></div> {t("statusi.sobaKratko.4")}</div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-slate-500/50"></div> {t("statusi.sobaKratko.5")}</div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("rezervacije.pretragaPlaceholder")}
              className="pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <Select value={statusF} onValueChange={(v) => { setStatusF(v); setPage(1); }}>
            <SelectTrigger className="w-[180px]"><SelectValue placeholder={t("opste.status")} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("opste.sviStatusi")}</SelectItem>
              {STATUSI_REZERVACIJE.map((s) => (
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
                <TableHead>{t("rezervacije.kolone.broj")}</TableHead>
                <TableHead>{t("rezervacije.kolone.gost")}</TableHead>
                <TableHead>{t("rezervacije.kolone.soba")}</TableHead>
                <TableHead>{t("rezervacije.kolone.dolazak")}</TableHead>
                <TableHead>{t("rezervacije.kolone.odlazak")}</TableHead>
                <TableHead>{t("rezervacije.kolone.noci")}</TableHead>
                <TableHead>{t("rezervacije.kolone.iznos")}</TableHead>
                <TableHead>{t("opste.status")}</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground">{t("opste.ucitavanje")}</TableCell>
                </TableRow>
              )}
              {!isLoading && paginated.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground">{t("opste.nemaRezultata")}</TableCell>
                </TableRow>
              )}
              {paginated.map((r) => (
                <TableRow 
                  key={r.idRezervacije}
                  className={r.nacinRezervacije === 4 ? "bg-blue-50/50 dark:bg-blue-950/20" : ""}
                >
                  <TableCell className="whitespace-nowrap font-medium">
                    <div className="flex flex-col gap-1">
                      <span>{r.brojRezervacije}</span>
                      {r.nacinRezervacije === 4 && (
                        <span className="inline-flex items-center rounded-sm bg-[#003580] px-1.5 py-0.5 text-[10px] font-medium text-white max-w-fit">
                          Booking.com
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{r.imeGlavnogGosta || "—"}</TableCell>
                  <TableCell>{r.brojSobe || "—"}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDatum(r.datumDolaska)}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDatum(r.datumOdlaska)}</TableCell>
                  <TableCell className="whitespace-nowrap">{r.brojNocenja}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatNovac(r.ukupnaCijena)}</TableCell>
                  <TableCell><RezervacijaStatusBadge status={r.status} datumDolaska={r.datumDolaska} datumOdlaska={r.datumOdlaska} /></TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" disabled={akcijaUToku}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setDetails(r)}>
                          <Eye className="mr-2 h-4 w-4" /> {t("opste.detalji")}
                        </DropdownMenuItem>
                        {mozePrijava(r) && (
                          <DropdownMenuItem className="text-emerald-600 dark:text-emerald-400" onClick={() => prijavi(r.idRezervacije)}>
                            <LogIn className="mr-2 h-4 w-4" /> {t("rezervacije.prijava")}
                          </DropdownMenuItem>
                        )}
                        {r.status === StatusRezervacije.Prijavljena && (
                          <DropdownMenuItem className="text-amber-600 dark:text-amber-400" onClick={() => odjavi(r.idRezervacije)}>
                            <LogOut className="mr-2 h-4 w-4" /> {t("rezervacije.odjava")}
                          </DropdownMenuItem>
                        )}
                        {mozePrijava(r) && (
                          <DropdownMenuItem
                            onClick={() => confirm(t("rezervacije.potvrdaNoShow")) && promijeniStatus({ id: r.idRezervacije, status: StatusRezervacije.NijeSePojavio })}
                          >
                            <UserX className="mr-2 h-4 w-4" /> {t("rezervacije.nijeSePojavio")}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem asChild>
                          <Link to={`/rezervacije/nova?repeatId=${r.idRezervacije}`}>
                            <Calendar className="mr-2 h-4 w-4" /> {t("rezervacije.ponovi")}
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDownloadPdf(r.idRezervacije, r.brojRezervacije)}>
                          <FileText className="mr-2 h-4 w-4" /> {t("rezervacije.preuzmiFakturu")}
                        </DropdownMenuItem>
                        {r.status === StatusRezervacije.Potvrdjena && (
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => handleOtkazi(r.idRezervacije)}
                          >
                            <XCircle className="mr-2 h-4 w-4" /> {t("rezervacije.otkazi")}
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
          <span>{t("rezervacije.stranicaUkupno", { stranica: page, ukupno: pages, broj: filtered.length })}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t("opste.prethodna")}</Button>
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>{t("opste.sljedeca")}</Button>
          </div>
        </div>
      </Card>

      <Dialog open={!!details} onOpenChange={(v) => !v && setDetails(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {details?.brojRezervacije}
              {details && <RezervacijaStatusBadge status={details.status} />}
            </DialogTitle>
          </DialogHeader>
          {details && (
            <div className="space-y-3 text-sm">
              <Row k={t("rezervacije.kolone.gost")} v={details.imeGlavnogGosta || "—"} />
              <Row k={t("rezervacije.kolone.soba")} v={details.brojSobe || "—"} />
              <Row k={t("rezervacije.kolone.dolazak")} v={formatDatum(details.datumDolaska)} />
              <Row k={t("rezervacije.kolone.odlazak")} v={formatDatum(details.datumOdlaska)} />
              <Row k={t("rezervacije.nocenja")} v={String(details.brojNocenja)} />
              <Row k={t("rezervacije.ukupnoGostiju")} v={String(details.ukupnoGostiju)} />
              <Row k={t("rezervacije.iznosUkupno")} v={formatNovac(details.ukupnaCijena)} />
              <Row k={t("opste.status")} v={statusLabel(details.status) || "—"} />
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={!!mapModalSoba} onOpenChange={(v) => !v && setMapModalSoba(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{t("rezervacije.mapaModal", { broj: mapModalSoba })}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
            {filtered.filter(r => r.brojSobe === mapModalSoba).length === 0 && (
              <div className="py-6 text-center text-muted-foreground border border-dashed rounded-md">
                <p>{t("rezervacije.sobaSlobodna")}</p>
              </div>
            )}
            {filtered.filter(r => r.brojSobe === mapModalSoba).map(r => (
              <div key={r.idRezervacije} className="p-3 border rounded-md bg-muted/20">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-semibold">{r.imeGlavnogGosta || "—"}</span>
                  <RezervacijaStatusBadge status={r.status} />
                </div>
                <div className="grid grid-cols-2 text-sm text-muted-foreground gap-1">
                  <div>{t("rezervacije.dolazakX", { datum: formatDatum(r.datumDolaska) })}</div>
                  <div>{t("rezervacije.odlazakX", { datum: formatDatum(r.datumOdlaska) })}</div>
                  <div>{t("rezervacije.brojNociX", { broj: r.brojNocenja })}</div>
                  <div>{t("rezervacije.iznosX", { iznos: formatNovac(r.ukupnaCijena) })}</div>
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
