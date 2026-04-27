import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSobe } from "@/hooks/useSobe";
import { useRezervacijeMutations } from "@/hooks/useRezervacije";
import { NacinRezervacije, NacinRezervacijeLabel } from "@/types/rezervacija.types";
import { StatusSobe } from "@/types/soba.types";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function NovaRezervacija() {
  const { data: sobe = [] } = useSobe();
  const { create } = useRezervacijeMutations();
  const navigate = useNavigate();

  const [sobaId, setSobaId] = useState<string>("");
  const [ime, setIme] = useState("");
  const [email, setEmail] = useState("");
  const [telefon, setTelefon] = useState("");
  const today = new Date().toISOString().slice(0, 10);
  const [datumDolaska, setDatumDolaska] = useState(today);
  const [datumOdlaska, setDatumOdlaska] = useState(today);
  const [odraslih, setOdraslih] = useState(1);
  const [djece, setDjece] = useState(0);
  const [popust, setPopust] = useState(0);
  const [nacin, setNacin] = useState<string>(String(NacinRezervacije.Direktno));
  const [zahtjevi, setZahtjevi] = useState("");

  const dostupne = sobe.filter((s) => s.status !== StatusSobe.VanFunkcije);
  const selected = sobe.find((s) => String(s.idSobe) === sobaId);

  const nights = useMemo(() => {
    const d1 = new Date(datumDolaska).getTime();
    const d2 = new Date(datumOdlaska).getTime();
    const n = Math.round((d2 - d1) / 86400000);
    return Math.max(0, n);
  }, [datumDolaska, datumOdlaska]);

  const total = selected && nights > 0 ? selected.cijenaPoNociBAM * nights * (1 - popust / 100) : 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) { toast.error("Odaberite sobu"); return; }
    if (nights <= 0) { toast.error("Datum odlaska mora biti poslije dolaska"); return; }
    if (!ime.trim()) { toast.error("Unesite ime gosta"); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast.error("Neispravan email"); return; }

    create.mutate({
      sobaId: selected.idSobe,
      datumDolaska,
      datumOdlaska,
      brojOdraslih: odraslih,
      brojDjece: djece,
      cijenaPoNoci: selected.cijenaPoNociBAM,
      popust,
      nacinRezervacije: Number(nacin) as NacinRezervacije,
      zahtjevi,
      imeGlavnogGosta: ime,
      emailGosta: email,
      telefonGosta: telefon,
    }, { onSuccess: () => navigate("/rezervacije") });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Nova rezervacija</h1>
        <p className="text-sm text-muted-foreground">Unesite podatke o gostu i boravku</p>
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="space-y-4 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Soba i termin</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <Label>Soba *</Label>
                <Select value={sobaId} onValueChange={setSobaId}>
                  <SelectTrigger><SelectValue placeholder="Odaberi sobu..." /></SelectTrigger>
                  <SelectContent>
                    {dostupne.map((s) => (
                      <SelectItem key={s.idSobe} value={String(s.idSobe)}>
                        Soba {s.brojSobe} · {s.cijenaPoNociBAM} BAM/noć
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Datum dolaska</Label><Input type="date" value={datumDolaska} onChange={(e) => setDatumDolaska(e.target.value)} /></div>
              <div className="space-y-2"><Label>Datum odlaska</Label><Input type="date" value={datumOdlaska} onChange={(e) => setDatumOdlaska(e.target.value)} /></div>
              <div className="space-y-2"><Label>Odraslih</Label><Input type="number" min={1} value={odraslih} onChange={(e) => setOdraslih(Number(e.target.value))} /></div>
              <div className="space-y-2"><Label>Djece</Label><Input type="number" min={0} value={djece} onChange={(e) => setDjece(Number(e.target.value))} /></div>
            </div>
          </Card>

          <Card className="space-y-4 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Gost</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2"><Label>Ime i prezime *</Label><Input value={ime} onChange={(e) => setIme(e.target.value)} required /></div>
              <div className="space-y-2"><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div className="space-y-2"><Label>Telefon</Label><Input value={telefon} onChange={(e) => setTelefon(e.target.value)} /></div>
            </div>
          </Card>

          <Card className="space-y-4 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Dodatno</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Način rezervacije</Label>
                <Select value={nacin} onValueChange={setNacin}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(NacinRezervacijeLabel).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Popust (%)</Label><Input type="number" min={0} max={100} value={popust} onChange={(e) => setPopust(Number(e.target.value))} /></div>
              <div className="space-y-2 md:col-span-2"><Label>Posebni zahtjevi</Label><Textarea rows={3} value={zahtjevi} onChange={(e) => setZahtjevi(e.target.value)} /></div>
            </div>
          </Card>
        </div>

        <Card className="h-fit space-y-4 p-6 lg:sticky lg:top-24">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Pregled</h2>
          <div className="space-y-3 text-sm">
            <SumRow k="Soba" v={selected ? `${selected.brojSobe}` : "—"} />
            <SumRow k="Cijena / noć" v={selected ? `${selected.cijenaPoNociBAM} BAM` : "—"} />
            <SumRow k="Noćenja" v={String(nights)} />
            <SumRow k="Popust" v={`${popust}%`} />
            <div className="my-2 border-t" />
            <div className="flex items-end justify-between">
              <span className="text-muted-foreground">Ukupno</span>
              <span className="text-2xl font-semibold tracking-tight">{total.toFixed(2)} BAM</span>
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={create.isPending}>
            {create.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Potvrdi rezervaciju
          </Button>
          <Button type="button" variant="outline" className="w-full" onClick={() => navigate(-1)}>Odustani</Button>
        </Card>
      </form>
    </div>
  );
}

function SumRow({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><span className="text-muted-foreground">{k}</span><span className="font-medium">{v}</span></div>;
}
