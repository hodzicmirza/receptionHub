import { useEffect, useState } from "react";
import { useSviGosti, useObrisiGosta } from "@/hooks/useGosti";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Search, Image as ImageIcon, Star, Trash2, Plus, FileText, CalendarPlus } from "lucide-react";
import { TipGosta, GostDto } from "@/types/dtos/gost.dto";
import { getStoredUser } from "@/services/authService";
import { GostFormDialog } from "@/components/gosti/GostFormDialog";
import { Link } from "react-router-dom";
import api from "@/services/api";
import { toast } from "sonner";
import { useI18n } from "@/i18n";

export default function Gosti() {
  const { t } = useI18n();
  const user = getStoredUser();
  const isAdmin = user?.pozicija === "Admin";
  
  const [stranica, setStranica] = useState(1);
  const [pretraga, setPretraga] = useState("");
  // Debounce - ne šalji zahtjev na svaki pritisak tipke
  const [pretragaDebounced, setPretragaDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setPretragaDebounced(pretraga.trim()), 300);
    return () => clearTimeout(t);
  }, [pretraga]);
  const { data, isLoading } = useSviGosti(stranica, 50, pretragaDebounced || undefined);
  const [ucitavaDokument, setUcitavaDokument] = useState<number | null>(null);

  // Slika dokumenta se dohvata tek kad se zatraži (ranije je lista slala sve skenove - više MB)
  const prikaziDokument = async (id: number) => {
    setUcitavaDokument(id);
    try {
      const res = await api.get<{ slikaDokumenta: string }>(`/Gost/${id}/dokument`);
      setSlikaZaPrikaz(res.data.slikaDokumenta);
    } catch (e) {
      toast.error((e as Error).message || t("poruke.greskaDokument"));
    } finally {
      setUcitavaDokument(null);
    }
  };
  const { mutate: obrisiGosta, isPending: isDeleting } = useObrisiGosta();
  
  const [slikaZaPrikaz, setSlikaZaPrikaz] = useState<string | null>(null);
  const [gostZaBrisanje, setGostZaBrisanje] = useState<GostDto | null>(null);
  const [openForm, setOpenForm] = useState(false);

  const gosti = data?.podaci || [];

  const handleDownloadPdf = async () => {
    try {
      const response = await api.get(`/Gost/pdfLista`, { params: { pretraga: pretragaDebounced || undefined }, responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${t("gosti.fajlLista")}_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(t("gosti.greskaPdf"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("gosti.naslov")}</h1>
          <p className="text-sm text-muted-foreground">{t("gosti.podnaslov")}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="border-gold/50 hover:bg-gold/10" onClick={handleDownloadPdf}>
            <FileText className="mr-2 h-4 w-4 text-gold" /> {t("gosti.pdfIzvjestaj")}
          </Button>
          {isAdmin && (
            <Button onClick={() => setOpenForm(true)}>
              <Plus className="mr-2 h-4 w-4" /> {t("gosti.noviGost")}
            </Button>
          )}
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input 
              placeholder={t("gosti.pretraga")} 
              className="pl-9" 
              value={pretraga} 
              onChange={(e) => {
                setPretraga(e.target.value);
                setStranica(1);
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
                <TableHead>{t("gosti.kolone.ime")}</TableHead>
                <TableHead>{t("gosti.kolone.kontakt")}</TableHead>
                <TableHead>{t("gosti.kolone.email")}</TableHead>
                <TableHead>{t("gosti.kolone.telefon")}</TableHead>
                <TableHead>{t("gosti.kolone.vip")}</TableHead>
                <TableHead>{t("gosti.kolone.dokument")}</TableHead>
                <TableHead className="w-[120px] text-right">{t("opste.akcije")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-4">{t("opste.ucitavanje")}</TableCell>
                </TableRow>
              )}
              {!isLoading && gosti.length === 0 && (
                <TableRow>
                  <TableCell colSpan={isAdmin ? 7 : 6} className="text-center py-4 text-muted-foreground">{t("gosti.nemaGostiju")}</TableCell>
                </TableRow>
              )}
              {gosti.map((g) => (
                <TableRow key={g.idGosta} className={g.vipGost ? "border border-gold/60" : ""}>
                  <TableCell className="font-medium">
                    {g.tipGosta === TipGosta.PravnoLice ? g.nazivFirme : `${g.ime ?? ""} ${g.prezime ?? ""}`.trim()}
                  </TableCell>
                  <TableCell>{g.tipGosta === TipGosta.PravnoLice ? (g.kontaktOsoba || "—") : "—"}</TableCell>
                  <TableCell>{g.email || "—"}</TableCell>
                  <TableCell>{g.brojTelefona || "—"}</TableCell>
                  <TableCell>
                    {g.vipGost ? <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" /> : "—"}
                  </TableCell>
                  <TableCell>
                    {g.imaDokument ? (
                      <Button variant="outline" size="sm" disabled={ucitavaDokument === g.idGosta} onClick={() => prikaziDokument(g.idGosta)}>
                        <ImageIcon className="mr-2 h-4 w-4" />
                        {ucitavaDokument === g.idGosta ? t("opste.ucitavanje") : t("gosti.prikaziSken")}
                      </Button>
                    ) : (
                      <span className="text-muted-foreground text-xs">{t("gosti.nemaSlike")}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end items-center gap-1">
                      <Button asChild variant="ghost" size="icon" className="text-primary hover:text-primary/90" title={t("gosti.rezervacijaZaGosta")}>
                        <Link to={`/rezervacije/nova?gostId=${g.idGosta}`}>
                          <CalendarPlus className="h-4 w-4" />
                        </Link>
                      </Button>
                      {isAdmin && (
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive/90" onClick={() => setGostZaBrisanje(g)} title={t("gosti.obrisiGosta")}>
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
        {(data?.ukupnoStranica ?? 1) > 1 && (
          <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground">
            <span>{t("gosti.stranicaUkupno", { stranica, ukupno: data?.ukupnoStranica, broj: data?.ukupno })}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={stranica <= 1} onClick={() => setStranica((p) => p - 1)}>{t("opste.prethodna")}</Button>
              <Button variant="outline" size="sm" disabled={stranica >= (data?.ukupnoStranica ?? 1)} onClick={() => setStranica((p) => p + 1)}>{t("opste.sljedeca")}</Button>
            </div>
          </div>
        )}
      </Card>

      <Dialog open={!!slikaZaPrikaz} onOpenChange={(v) => !v && setSlikaZaPrikaz(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t("gosti.skeniraniDokument")}</DialogTitle>
          </DialogHeader>
          <div className="flex justify-center p-4">
            {slikaZaPrikaz && (slikaZaPrikaz.startsWith("data:application/pdf") ? (
              <object data={slikaZaPrikaz} type="application/pdf" className="h-[70vh] w-full rounded-md border">
                <p className="text-sm text-muted-foreground">{t("gosti.pdfNePrikazuje")}</p>
              </object>
            ) : (
              <img 
                src={slikaZaPrikaz} 
                alt={t("gosti.dokument")} 
                className="max-h-[70vh] rounded-md object-contain border"
              />
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!gostZaBrisanje} onOpenChange={(v) => !v && setGostZaBrisanje(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("gosti.sigurni")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("gosti.brisanjeOpis", { ime: (gostZaBrisanje?.nazivFirme || `${gostZaBrisanje?.ime ?? ""} ${gostZaBrisanje?.prezime ?? ""}`).trim() })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t("opste.odustani")}</AlertDialogCancel>
            <AlertDialogAction 
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90" 
              disabled={isDeleting}
              onClick={() => {
                if (gostZaBrisanje) {
                  obrisiGosta(gostZaBrisanje.idGosta, {
                    onSuccess: () => setGostZaBrisanje(null)
                  });
                }
              }}
            >
              {t("opste.obrisi")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {isAdmin && <GostFormDialog open={openForm} onOpenChange={setOpenForm} />}
    </div>
  );
}
