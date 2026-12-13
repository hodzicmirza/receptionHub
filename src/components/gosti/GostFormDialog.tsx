import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Star, Loader2 } from "lucide-react";
import { TipGosta } from "@/types/dtos/gost.dto";
import { useCreateGosta } from "@/hooks/useGosti";
import { toast } from "sonner";
import { tDinamicki, useI18n } from "@/i18n";
import { DOKUMENTI, DRZAVE } from "@/lib/konstante";

export function GostFormDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (o: boolean) => void }) {
  const { mutate: kreirajGosta, isPending } = useCreateGosta();
  const { t } = useI18n();

  const [tipGosta, setTipGosta] = useState<TipGosta>(TipGosta.FizickoLice);
  const [ime, setIme] = useState("");
  const [prezime, setPrezime] = useState("");
  const [nazivFirme, setNazivFirme] = useState("");
  const [kontaktOsoba, setKontaktOsoba] = useState("");
  const [email, setEmail] = useState("");
  const [telefon, setTelefon] = useState("");
  const [drzava, setDrzava] = useState("");
  const [tipDokumenta, setTipDokumenta] = useState("");
  const [slikaDokumenta, setSlikaDokumenta] = useState("");
  const [vipGost, setVipGost] = useState(false);

  const resetForm = () => {
    setTipGosta(TipGosta.FizickoLice);
    setIme(""); setPrezime(""); setNazivFirme(""); setKontaktOsoba("");
    setEmail(""); setTelefon(""); setDrzava(""); setTipDokumenta(""); setSlikaDokumenta(""); setVipGost(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tipGosta === TipGosta.FizickoLice && !ime.trim()) return toast.error(t("gosti.greske.ime"));
    if (tipGosta === TipGosta.PravnoLice && !nazivFirme.trim()) return toast.error(t("gosti.greske.firma"));
    if (!telefon && !email) return toast.error(t("gosti.greske.kontakt"));
    if (!tipDokumenta) return toast.error(t("gosti.greske.tipDokumenta"));
    if (!slikaDokumenta) return toast.error(t("gosti.greske.slikaDokumenta"));

    kreirajGosta({
      tipGosta,
      ime: tipGosta === TipGosta.FizickoLice ? ime.trim() : undefined,
      prezime: tipGosta === TipGosta.FizickoLice ? (prezime.trim() || undefined) : undefined,
      nazivFirme: tipGosta === TipGosta.PravnoLice ? nazivFirme.trim() : undefined,
      kontaktOsoba: tipGosta === TipGosta.PravnoLice ? (kontaktOsoba.trim() || undefined) : undefined,
      email: email || undefined,
      brojTelefona: telefon || undefined,
      drzava: drzava || undefined,
      tipDokumenta,
      slikaDokumenta,
      vipGost: vipGost
    }, {
      onSuccess: () => {
        toast.success(t("poruke.gostKreiran"));
        resetForm();
        onOpenChange(false);
      },
      onError: (err) => toast.error(err.message || t("poruke.greskaGostKreiranje"))
    });
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { if (!val) resetForm(); onOpenChange(val); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("gosti.noviGost")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label>{t("gostPolja.tipGosta")}</Label>
              <Select value={String(tipGosta)} onValueChange={(v) => setTipGosta(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={String(TipGosta.FizickoLice)}>{t("statusi.tipGosta.1")}</SelectItem>
                  <SelectItem value={String(TipGosta.PravnoLice)}>{t("statusi.tipGosta.2")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {tipGosta === TipGosta.FizickoLice ? (
              <>
                <div className="space-y-2">
                  <Label>{t("gostPolja.ime")}</Label>
                  <Input value={ime} onChange={e => setIme(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>{t("gostPolja.prezime")}</Label>
                  <Input value={prezime} onChange={e => setPrezime(e.target.value)} />
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>{t("gostPolja.nazivFirme")}</Label>
                  <Input value={nazivFirme} onChange={e => setNazivFirme(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>{t("gostPolja.kontaktOsoba")}</Label>
                  <Input value={kontaktOsoba} onChange={e => setKontaktOsoba(e.target.value)} />
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label>{t("gostPolja.email")}</Label>
              <Input type="email" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("gostPolja.telefon")}</Label>
              <Input type="tel" value={telefon} onChange={e => setTelefon(e.target.value)} />
            </div>
            
            <div className="space-y-2">
              <Label>{t("gostPolja.drzava")}</Label>
              <Select value={drzava} onValueChange={setDrzava}>
                <SelectTrigger><SelectValue placeholder={t("gostPolja.odaberiDrzavu")} /></SelectTrigger>
                <SelectContent>
                  {DRZAVE.map((d) => (
                    <SelectItem key={d} value={d}>{tDinamicki(`gostPolja.drzave.${d}`, d)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t("gostPolja.tipDokumenta")}</Label>
              <Select value={tipDokumenta} onValueChange={setTipDokumenta}>
                <SelectTrigger><SelectValue placeholder={t("gostPolja.odaberiTip")} /></SelectTrigger>
                <SelectContent>
                  {DOKUMENTI.map((d) => (
                    <SelectItem key={d} value={d}>{tDinamicki(`gostPolja.dokumenti.${d}`, d)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("gostPolja.slikaDokumenta")}</Label>
              <Input type="file" accept="image/*,application/pdf" onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onloadend = () => setSlikaDokumenta(reader.result as string);
                  reader.readAsDataURL(file);
                } else setSlikaDokumenta("");
              }} />
            </div>
          </div>

          <div className="flex items-center space-x-2 pt-2 border-t mt-4">
            <Switch checked={vipGost} onCheckedChange={setVipGost} />
            <Label className="flex items-center gap-2 cursor-pointer font-medium text-gold" onClick={() => setVipGost(!vipGost)}>
              <Star className="h-4 w-4 fill-gold text-gold" /> {t("gostPolja.vipGost")}
            </Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("opste.odustani")}</Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("gosti.spremi")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
