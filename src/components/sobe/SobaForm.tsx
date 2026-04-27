import { useState } from "react";
import { AzurirajSobuDto, KreirajSobuDto, Soba, StatusSobe, TipSobe, TipSobeLabel } from "@/types/soba.types";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";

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
  initial?: Soba;
  onSubmit: (dto: KreirajSobuDto | AzurirajSobuDto) => void;
  loading?: boolean;
}) {
  const [form, setForm] = useState<Partial<Soba>>(
    initial || {
      brojSobe: "",
      tipSobe: TipSobe.Standard,
      maksimalnoGostiju: 2,
      brojKreveta: 1,
      cijenaPoNociBAM: 100,
      imaTv: true,
      imaWiFi: true,
      imaKlimu: true,
      imaKupatilo: true,
      imaTus: true,
    }
  );

  const set = <K extends keyof Soba>(k: K, v: Soba[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.brojSobe) return;
    onSubmit(form as KreirajSobuDto);
  };

  const amenities: Array<[keyof Soba, string]> = [
    ["imaTv", "TV"],
    ["imaWiFi", "WiFi"],
    ["imaKlimu", "Klima"],
    ["imaMiniBar", "Mini-bar"],
    ["imaPogledNaGrad", "Pogled na grad"],
    ["imaRadniSto", "Radni sto"],
    ["imaFen", "Fen"],
    ["imaPeglu", "Pegla"],
    ["imaKupatilo", "Kupatilo"],
    ["imaTus", "Tuš"],
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Nova soba" : "Uredi sobu"}</DialogTitle>
          <DialogDescription>Popunite osnovne podatke i sadržaje sobe.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Broj sobe *</Label>
              <Input value={form.brojSobe || ""} onChange={(e) => set("brojSobe", e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Tip sobe</Label>
              <Select value={String(form.tipSobe)} onValueChange={(v) => set("tipSobe", Number(v) as TipSobe)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(TipSobeLabel).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Cijena / noć (BAM)</Label>
              <Input type="number" min={0} value={form.cijenaPoNociBAM || 0} onChange={(e) => set("cijenaPoNociBAM", Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>Max. gostiju</Label>
              <Input type="number" min={1} value={form.maksimalnoGostiju || 1} onChange={(e) => set("maksimalnoGostiju", Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>Broj kreveta</Label>
              <Input type="number" min={1} value={form.brojKreveta || 1} onChange={(e) => set("brojKreveta", Number(e.target.value))} />
            </div>
            {mode === "edit" && (
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={String(form.status ?? StatusSobe.Slobodna)} onValueChange={(v) => set("status", Number(v) as StatusSobe)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Slobodna</SelectItem>
                    <SelectItem value="1">Zauzeta</SelectItem>
                    <SelectItem value="2">Čišćenje</SelectItem>
                    <SelectItem value="3">Rezervisana</SelectItem>
                    <SelectItem value="4">Van funkcije</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>Kratki opis</Label>
            <Input value={form.kratkiOpis || ""} onChange={(e) => set("kratkiOpis", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Opis</Label>
            <Textarea rows={3} value={form.opis || ""} onChange={(e) => set("opis", e.target.value)} />
          </div>

          <div>
            <Label className="mb-3 block">Sadržaji</Label>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {amenities.map(([k, label]) => (
                <label key={String(k)} className="flex items-center justify-between rounded-md border bg-card px-3 py-2">
                  <span className="text-sm">{label}</span>
                  <Switch checked={!!form[k]} onCheckedChange={(v) => set(k as any, v as any)} />
                </label>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Odustani</Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === "create" ? "Kreiraj" : "Sačuvaj"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
