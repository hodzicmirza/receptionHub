import { useState } from "react";
import { AzurirajSobuDto, KreirajSobuDto, SobaDto, StatusSobe, TipSobe } from "@/types/dtos/soba.dto";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";
import { tDinamicki, useI18n } from "@/i18n";

const TIPOVI_SOBE = [1, 2, 3, 4];
const STATUSI_SOBE = [1, 2, 3, 4, 5];

type Mode = "create" | "edit";

export function SobaForm({
  open,
  onOpenChange,
  mode,
  initial,
  onSubmit,
  loading,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  mode: Mode;
  initial?: SobaDto;
  onSubmit: (dto: KreirajSobuDto | AzurirajSobuDto) => void;
  loading?: boolean;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState<Partial<SobaDto>>(
    initial || {
      brojSobe: "",
      tipSobe: TipSobe.Jednokrevetna,
      maksimalnoGostiju: 2,
      brojKreveta: 1,
      cijenaPoNociBAM: 100,
      status: StatusSobe.Slobodna,
      imaTv: true,
      imaWiFi: true,
      imaKlimu: true,
      imaKupatilo: true,
      imaTus: true,
    }
  );

  const setValue = <K extends keyof SobaDto>(k: K, v: SobaDto[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.brojSobe) return;
    onSubmit(form as KreirajSobuDto);
  };

  const amenities: Array<[keyof SobaDto, string]> = (
    ["imaTv", "imaWiFi", "imaKlimu", "imaMiniBar", "imaPogledNaGrad", "imaRadniSto", "imaFen", "imaPeglu", "imaKupatilo", "imaTus"] as const
  ).map((k) => [k, tDinamicki(`sobe.sadrzaj.${k}`, k)]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? t("sobe.novaSoba") : t("sobe.forma.urediNaslov", { broj: initial?.brojSobe })}</DialogTitle>
          <DialogDescription>{t("sobe.forma.opis")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>{t("sobe.forma.brojSobe")}</Label>
              <Input value={form.brojSobe || ""} onChange={(e) => setValue("brojSobe", e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>{t("sobe.forma.tipSobe")}</Label>
              <Select value={String(form.tipSobe)} onValueChange={(v) => setValue("tipSobe", Number(v) as TipSobe)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TIPOVI_SOBE.map((tp) => (
                    <SelectItem key={tp} value={String(tp)}>{tDinamicki(`statusi.tipSobe.${tp}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("sobe.forma.cijena")}</Label>
              <Input type="number" min={0} value={form.cijenaPoNociBAM || 0} onChange={(e) => setValue("cijenaPoNociBAM", Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>{t("sobe.forma.maxGostiju")}</Label>
              <Input type="number" min={1} value={form.maksimalnoGostiju || 1} onChange={(e) => setValue("maksimalnoGostiju", Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>{t("sobe.forma.brojKreveta")}</Label>
              <Input type="number" min={1} value={form.brojKreveta || 1} onChange={(e) => setValue("brojKreveta", Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>{t("opste.status")}</Label>
              <Select value={String(form.status ?? StatusSobe.Slobodna)} onValueChange={(v) => setValue("status", Number(v) as StatusSobe)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSI_SOBE.map((st) => (
                    <SelectItem key={st} value={String(st)}>{tDinamicki(`statusi.sobaKratko.${st}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t("sobe.forma.kratkiOpis")}</Label>
            <Input value={form.kratkiOpis || ""} onChange={(e) => setValue("kratkiOpis", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>{t("sobe.forma.opisPolje")}</Label>
            <Textarea rows={3} value={form.opis || ""} onChange={(e) => setValue("opis", e.target.value)} />
          </div>

          <div>
            <Label className="mb-3 block">{t("sobe.forma.sadrzaji")}</Label>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {amenities.map(([k, label]) => (
                <label key={String(k)} className="flex items-center justify-between rounded-md border bg-card px-3 py-2">
                  <span className="text-sm">{label}</span>
                  <Switch checked={!!form[k]} onCheckedChange={(v) => setValue(k as any, v as any)} />
                </label>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("opste.odustani")}</Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === "create" ? t("sobe.forma.kreiraj") : t("opste.sacuvaj")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
