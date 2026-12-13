import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSveSobe } from "@/hooks/useSobe";
import { useKreirajRezervaciju, useRezervacijaPoId, useDostupneSobe } from "@/hooks/useRezervacije";
import { useCreateGosta, useGostPoId, usePretraziGoste, useAzurirajGosta } from "@/hooks/useGosti";
import { NacinRezervacije } from "@/types/dtos/rezervacija.dto";
import { StatusSobe } from "@/types/dtos/soba.dto";
import { TipGosta } from "@/types/dtos/gost.dto";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, Search, X, Star } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { formatNovac, tDinamicki, useI18n } from "@/i18n";
import { DOKUMENTI, DRZAVE } from "@/lib/konstante";

const NACINI = [NacinRezervacije.Direktno, NacinRezervacije.Telefon, NacinRezervacije.Email, NacinRezervacije.BookingCom];

export default function NovaRezervacija() {
  const { t } = useI18n();
  const { data: sobe = [] } = useSveSobe();
  const { mutate: kreirajRezervaciju, isPending: isKreirajPending } = useKreirajRezervaciju();
  const { mutate: kreirajGosta, isPending: isGostPending } = useCreateGosta();
  const { mutateAsync: azurirajGosta } = useAzurirajGosta();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const repeatId = searchParams.get("repeatId");

  const [sobaId, setSobaId] = useState<string>("");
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
  // Lokalni datum (toISOString je UTC - poslije ponoći bi pokazivao jučerašnji datum)
  const lokalniDatum = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const dodajDane = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return lokalniDatum(d); };
  const today = lokalniDatum(new Date());
  const [datumDolaska, setDatumDolaska] = useState(today);
  const [datumOdlaska, setDatumOdlaska] = useState(dodajDane(today, 1));
  const [odraslih, setOdraslih] = useState<number | string>(1);
  const [djece, setDjece] = useState<number | string>(0);
  const [popust, setPopust] = useState(0);
  const [nacin, setNacin] = useState<string>(String(NacinRezervacije.Direktno));
  const [zahtjevi, setZahtjevi] = useState("");

  const [dodatniGosti, setDodatniGosti] = useState<{ime: string, prezime: string}[]>([]);
  const ukupnoGostiju = (Number(odraslih) || 0) + (Number(djece) || 0);

  useEffect(() => {
    if (ukupnoGostiju > 1) {
      const tren = [...dodatniGosti];
      while(tren.length < ukupnoGostiju - 1) tren.push({ ime: "", prezime: "" });
      if(tren.length > ukupnoGostiju - 1) tren.length = ukupnoGostiju - 1;
      setDodatniGosti(tren);
    } else {
      setDodatniGosti([]);
    }
  }, [ukupnoGostiju]);

  // Gost pretraga i odabir
  const gostIdParam = searchParams.get("gostId");
  const [selectedGostId, setSelectedGostId] = useState<number | null>(gostIdParam ? Number(gostIdParam) : null);
  const [gostPretraga, setGostPretraga] = useState("");

  const { data: repeatRezervacija } = useRezervacijaPoId(repeatId ? Number(repeatId) : 0);
  const { data: odabraniGost } = useGostPoId(selectedGostId || 0);
  const { data: gostiRezultati = [], isLoading: isLoadingGosti } = usePretraziGoste(gostPretraga);

  // 1. Prefill data if duplicating/repeating reservation
  useEffect(() => {
    if (repeatRezervacija) {
      setSobaId(String(repeatRezervacija.sobaId));
      setOdraslih(repeatRezervacija.brojOdraslih);
      setDjece(repeatRezervacija.brojDjece);
      setPopust(repeatRezervacija.popust ?? 0);
      setNacin(String(repeatRezervacija.nacinRezervacije));
      setZahtjevi(repeatRezervacija.zahtjevi ?? "");
      
      const glavniGost = repeatRezervacija.gosti?.find(g => g.jeGlavniGost);
      if (glavniGost) {
        setSelectedGostId(glavniGost.gostId);
        if (glavniGost.imeGosta) {
          setGostPretraga(glavniGost.imeGosta);
        }
      }
    }
  }, [repeatRezervacija]);

  // 2. Prefill guest details if guest selected from history
  useEffect(() => {
    if (odabraniGost) {
      setTipGosta(odabraniGost.tipGosta || TipGosta.FizickoLice);
      setIme(odabraniGost.ime || "");
      setPrezime(odabraniGost.prezime || "");
      setNazivFirme(odabraniGost.nazivFirme || "");
      setKontaktOsoba(odabraniGost.kontaktOsoba || "");
      setEmail(odabraniGost.email || "");
      setTelefon(odabraniGost.brojTelefona || "");
      setDrzava(odabraniGost.drzava || "");
      setVipGost(!!odabraniGost.vipGost);
      if (!gostPretraga) {
        setGostPretraga(odabraniGost.tipGosta === TipGosta.PravnoLice ? odabraniGost.nazivFirme || "" : `${odabraniGost.ime || ""} ${odabraniGost.prezime || ""}`.trim());
      }
    }
  }, [odabraniGost]);

  // Sobe koje su SLOBODNE za cijeli odabrani period i u koje stane broj gostiju (provjera na backendu)
  const { data: dostupne = [], isFetching: isLoadingDostupne } = useDostupneSobe(datumDolaska, datumOdlaska, Math.max(1, ukupnoGostiju));
  const selected = sobe.find((s) => String(s.idSobe) === sobaId);
  const selectedDostupna = dostupne.some((s) => String(s.idSobe) === sobaId);

  // Ako odabrana soba više nije slobodna za nove datume/broj gostiju - poništi izbor
  useEffect(() => {
    if (sobaId && !isLoadingDostupne && dostupne.length >= 0 && !selectedDostupna && datumOdlaska > datumDolaska) {
      setSobaId("");
    }
  }, [dostupne, isLoadingDostupne]); // eslint-disable-line react-hooks/exhaustive-deps

  // Odlazak mora biti barem dan poslije dolaska
  useEffect(() => {
    if (datumOdlaska <= datumDolaska) setDatumOdlaska(dodajDane(datumDolaska, 1));
  }, [datumDolaska]); // eslint-disable-line react-hooks/exhaustive-deps

  const nights = useMemo(() => {
    const d1 = new Date(datumDolaska).getTime();
    const d2 = new Date(datumOdlaska).getTime();
    const n = Math.round((d2 - d1) / 86400000);
    return Math.max(0, n);
  }, [datumDolaska, datumOdlaska]);

  const total = selected && nights > 0 ? selected.cijenaPoNociBAM * nights * (1 - popust / 100) : 0;

  const isPending = isKreirajPending || isGostPending;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !selectedDostupna) { toast.error(t("novaRezervacija.greske.odaberiSobu")); return; }
    if (popust < 0 || popust > 100) { toast.error(t("novaRezervacija.greske.popust")); return; }
    if (nights <= 0) { toast.error(t("novaRezervacija.greske.datumi")); return; }
    if (tipGosta === TipGosta.FizickoLice && !ime.trim()) { toast.error(t("novaRezervacija.greske.ime")); return; }
    if (tipGosta === TipGosta.PravnoLice && !nazivFirme.trim()) { toast.error(t("novaRezervacija.greske.firma")); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast.error(t("novaRezervacija.greske.email")); return; }

    if (!telefon && !email) {
      toast.error(t("novaRezervacija.greske.kontakt"));
      return;
    }
    
    if (!selectedGostId) {
      if (!tipDokumenta) { toast.error(t("novaRezervacija.greske.tipDokumenta")); return; }
      if (!slikaDokumenta) { toast.error(t("novaRezervacija.greske.slikaDokumenta")); return; }
    }

    const handleSpremiRezervaciju = async (gostId: number) => {
      // Pratioci se šalju zajedno sa rezervacijom - backend ih kreira u istoj transakciji
      const pratioci = dodatniGosti
        .filter((dg) => dg.ime.trim())
        .map((dg) => ({ ime: dg.ime.trim(), prezime: dg.prezime.trim() || undefined }));

      kreirajRezervaciju(
        {
          sobaId: selected.idSobe,
          datumDolaska,
          datumOdlaska,
          brojOdraslih: Number(odraslih) || 1,
          brojDjece: Number(djece) || 0,
          cijenaPoNoci: selected.cijenaPoNociBAM,
          popust: popust > 0 ? popust : undefined,
          nacinRezervacije: Number(nacin) as NacinRezervacije,
          zahtjevi: zahtjevi || undefined,
          slikaDokumenta: slikaDokumenta || undefined,
          gostIds: [gostId],
          glavniGostId: gostId,
          dodatniGosti: pratioci.length ? pratioci : undefined,
        },
        {
          onSuccess: () => navigate("/rezervacije"),
        }
      );
    };

    if (selectedGostId) {
      azurirajGosta({
        id: selectedGostId,
        dto: {
          ime: tipGosta === TipGosta.FizickoLice ? ime.trim() : undefined,
          prezime: tipGosta === TipGosta.FizickoLice ? (prezime.trim() || undefined) : undefined,
          nazivFirme: tipGosta === TipGosta.PravnoLice ? nazivFirme.trim() : undefined,
          kontaktOsoba: tipGosta === TipGosta.PravnoLice ? (kontaktOsoba.trim() || undefined) : undefined,
          email: email || undefined,
          brojTelefona: telefon || undefined,
          drzava: drzava || undefined,
          slikaDokumenta: slikaDokumenta || undefined,
          vipGost: vipGost,
        }
      }).then(() => {
        handleSpremiRezervaciju(selectedGostId);
      }).catch((err) => {
        toast.error(t("novaRezervacija.greske.azuriranjeGosta"));
      });
    } else {
      kreirajGosta(
        {
          tipGosta: tipGosta,
          ime: tipGosta === TipGosta.FizickoLice ? ime.trim() : undefined,
          prezime: tipGosta === TipGosta.FizickoLice ? (prezime.trim() || undefined) : undefined,
          nazivFirme: tipGosta === TipGosta.PravnoLice ? nazivFirme.trim() : undefined,
          kontaktOsoba: tipGosta === TipGosta.PravnoLice ? (kontaktOsoba.trim() || undefined) : undefined,
          email: email || undefined,
          brojTelefona: telefon || undefined,
          drzava: drzava || undefined,
          tipDokumenta: tipDokumenta,
          slikaDokumenta: slikaDokumenta,
          vipGost: vipGost,
        },
        {
          onSuccess: (noviGost) => {
            handleSpremiRezervaciju(noviGost.idGosta);
          },
          onError: (error) => toast.error(error.message || t("poruke.greskaGostKreiranje")),
        }
      );
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("novaRezervacija.naslov")}</h1>
        <p className="text-sm text-muted-foreground">{t("novaRezervacija.podnaslov")}</p>
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="space-y-4 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("novaRezervacija.sobaITermin")}</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <Label>{t("novaRezervacija.soba")}</Label>
                <Select value={sobaId} onValueChange={setSobaId}>
                  <SelectTrigger>
                    <SelectValue placeholder={isLoadingDostupne ? t("novaRezervacija.provjeravam") : dostupne.length ? t("novaRezervacija.odaberiSobu", { broj: dostupne.length }) : t("novaRezervacija.nemaSoba")} />
                  </SelectTrigger>
                  <SelectContent>
                    {dostupne.map((s) => (
                      <SelectItem key={s.idSobe} value={String(s.idSobe)}>
                        {t("novaRezervacija.sobaStavka", { broj: s.brojSobe })} · {s.kratkiOpis || s.opis || t("novaRezervacija.doOsoba", { broj: s.maksimalnoGostiju })} · {t("novaRezervacija.poNoci", { cijena: formatNovac(s.cijenaPoNociBAM, 0) })}
                        {s.status === StatusSobe.Ciscenje ? t("novaRezervacija.naCiscenju") : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">{t("novaRezervacija.napomenaSobe", { broj: Math.max(1, ukupnoGostiju) })}</p>
              </div>
              <div className="space-y-2"><Label>{t("novaRezervacija.datumDolaska")}</Label><Input type="date" value={datumDolaska} onChange={(e) => setDatumDolaska(e.target.value)} min={today} /></div>
              <div className="space-y-2"><Label>{t("novaRezervacija.datumOdlaska")}</Label><Input type="date" value={datumOdlaska} onChange={(e) => setDatumOdlaska(e.target.value)} min={dodajDane(datumDolaska, 1)} /></div>
              <div className="space-y-2"><Label>{t("novaRezervacija.odraslih")}</Label><Input type="number" min={1} max={10} value={odraslih} onChange={(e) => setOdraslih(e.target.value === "" ? "" : Number(e.target.value).toString())} /></div>
              <div className="space-y-2"><Label>{t("novaRezervacija.djece")}</Label><Input type="number" min={0} max={5} value={djece} onChange={(e) => setDjece(e.target.value === "" ? "" : Number(e.target.value).toString())} /></div>
            </div>
          </Card>

          <Card className="space-y-4 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("novaRezervacija.gost")}</h2>
            
            {/* Brza pretraga gostiju iz baze (historija) */}
            <div className="space-y-2 relative">
              <Label>{t("novaRezervacija.pretraziHistoriju")}</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t("novaRezervacija.pretragaPlaceholder")}
                  className="pl-9 pr-9"
                  value={gostPretraga}
                  onChange={(e) => {
                    setGostPretraga(e.target.value);
                    if (!e.target.value) {
                      setSelectedGostId(null);
                      setTipGosta(TipGosta.FizickoLice);
                      setIme("");
                      setPrezime("");
                      setNazivFirme("");
                      setKontaktOsoba("");
                      setEmail("");
                      setTelefon("");
                    }
                  }}
                />
                {gostPretraga && (
                  <button
                    type="button"
                    onClick={() => {
                      setGostPretraga("");
                      setSelectedGostId(null);
                      setTipGosta(TipGosta.FizickoLice);
                      setIme("");
                      setPrezime("");
                      setNazivFirme("");
                      setKontaktOsoba("");
                      setEmail("");
                      setTelefon("");
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              
              {/* Rezultati pretrage */}
              {gostPretraga.length >= 2 && !selectedGostId && (
                <div className="absolute z-10 w-full mt-1 max-h-60 overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
                  {isLoadingGosti && <div className="p-2 text-sm text-muted-foreground">{t("novaRezervacija.pretrazivanje")}</div>}
                  {!isLoadingGosti && gostiRezultati.length === 0 && (
                    <div className="p-2 text-sm text-muted-foreground">{t("novaRezervacija.nemaGostiju")}</div>
                  )}
                  {!isLoadingGosti && gostiRezultati.map((g) => (
                    <button
                      key={g.idGosta}
                      type="button"
                      className="w-full text-left rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
                      onClick={() => {
                        setSelectedGostId(g.idGosta);
                        setTipGosta(g.tipGosta || TipGosta.FizickoLice);
                        setIme(g.ime || "");
                        setPrezime(g.prezime || "");
                        setNazivFirme(g.nazivFirme || "");
                        setKontaktOsoba(g.kontaktOsoba || "");
                        setEmail(g.email || "");
                        setTelefon(g.brojTelefona || "");
                        const display = g.tipGosta === TipGosta.PravnoLice ? g.nazivFirme : `${g.ime} ${g.prezime || ""}`.trim();
                        setGostPretraga(display || "");
                      }}
                    >
                      <div className="font-medium">{g.tipGosta === TipGosta.PravnoLice ? g.nazivFirme : `${g.ime} ${g.prezime || ""}`.trim()}</div>
                      <div className="text-xs text-muted-foreground">
                        {g.brojTelefona && t("novaRezervacija.tel", { broj: g.brojTelefona })} {g.email && t("novaRezervacija.emailX", { email: g.email })}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedGostId && (
              <div className="rounded-md bg-primary/10 border border-primary/20 px-3 py-2 text-xs text-primary flex items-center justify-between">
                <span>{t("novaRezervacija.odabranGost", { id: selectedGostId })}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-auto p-1 text-xs hover:bg-primary/20"
                  onClick={() => {
                    setSelectedGostId(null);
                    setGostPretraga("");
                    setTipGosta(TipGosta.FizickoLice);
                    setIme("");
                    setPrezime("");
                    setNazivFirme("");
                    setKontaktOsoba("");
                    setEmail("");
                    setTelefon("");
                  }}
                >
                  {t("novaRezervacija.promijeniNovi")}
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <Label>{t("gostPolja.tipGosta")}</Label>
                <Select value={String(tipGosta)} onValueChange={(val) => setTipGosta(Number(val))} disabled={!!selectedGostId}>
                  <SelectTrigger><SelectValue placeholder={t("gostPolja.odaberiTipGosta")} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={String(TipGosta.FizickoLice)}>{t("gostPolja.fizickoLice")}</SelectItem>
                    <SelectItem value={String(TipGosta.PravnoLice)}>{t("gostPolja.pravnoLice")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {tipGosta === TipGosta.FizickoLice ? (
                <>
                  <div className="space-y-2">
                    <Label>{t("gostPolja.ime")}</Label>
                    <Input value={ime} onChange={(e) => setIme(e.target.value)} required placeholder={t("gostPolja.imePlaceholder")} disabled={!!selectedGostId} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("gostPolja.prezime")}</Label>
                    <Input value={prezime} onChange={(e) => setPrezime(e.target.value)} placeholder={t("gostPolja.prezimePlaceholder")} disabled={!!selectedGostId} />
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label>{t("gostPolja.nazivFirme")}</Label>
                    <Input value={nazivFirme} onChange={(e) => setNazivFirme(e.target.value)} required placeholder={t("gostPolja.nazivFirmePlaceholder")} disabled={!!selectedGostId} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("gostPolja.kontaktOsoba")}</Label>
                    <Input value={kontaktOsoba} onChange={(e) => setKontaktOsoba(e.target.value)} placeholder={t("gostPolja.kontaktOsobaPlaceholder")} disabled={!!selectedGostId} />
                  </div>
                </>
              )}
              <div className="space-y-2">
                <Label>{t("gostPolja.email")}</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("gostPolja.emailPlaceholder")} disabled={!!selectedGostId} />
              </div>
              <div className="space-y-2">
                <Label>{t("gostPolja.telefon")}</Label>
                <Input value={telefon} onChange={(e) => setTelefon(e.target.value)} placeholder="+387 61 xxx xxx" disabled={!!selectedGostId} />
              </div>
              <div className="space-y-2">
                <Label>{t("gostPolja.drzava")}</Label>
                <Select value={drzava} onValueChange={setDrzava} disabled={!!selectedGostId}>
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
                <Select value={tipDokumenta} onValueChange={setTipDokumenta} disabled={!!selectedGostId}>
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
                <Input type="file" accept="image/*,application/pdf" disabled={!!selectedGostId} onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onloadend = () => setSlikaDokumenta(reader.result as string);
                    reader.readAsDataURL(file);
                  } else {
                    setSlikaDokumenta("");
                  }
                }} />
              </div>
            </div>
            
            <div className="flex items-center space-x-2 pt-2 border-t mt-4">
              <Switch checked={vipGost} onCheckedChange={setVipGost} />
              <Label className="flex items-center gap-2 cursor-pointer font-medium text-gold" onClick={() => setVipGost(!vipGost)}>
                <Star className="h-4 w-4 fill-gold text-gold" /> {t("gostPolja.vipGost")}
              </Label>
            </div>
            
            <p className="text-xs text-muted-foreground mt-4">{t("novaRezervacija.obaveznoDokument")}</p>
          </Card>

          {dodatniGosti.length > 0 && (
            <Card className="space-y-4 p-6 bg-muted/30">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("novaRezervacija.dodatniGosti", { broj: dodatniGosti.length })}</h2>
              <div className="space-y-4">
                {dodatniGosti.map((dg, idx) => (
                  <div key={idx} className="grid grid-cols-2 gap-4 border-b pb-4 last:border-0 last:pb-0">
                    <div className="space-y-2">
                      <Label>{t("novaRezervacija.imeDodatnog", { broj: idx + 1 })}</Label>
                      <Input 
                        value={dg.ime} 
                        onChange={(e) => {
                          const novi = [...dodatniGosti];
                          novi[idx].ime = e.target.value;
                          setDodatniGosti(novi);
                        }} 
                        placeholder={t("novaRezervacija.imeKratko")} 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t("novaRezervacija.prezimeDodatnog", { broj: idx + 1 })}</Label>
                      <Input 
                        value={dg.prezime} 
                        onChange={(e) => {
                          const novi = [...dodatniGosti];
                          novi[idx].prezime = e.target.value;
                          setDodatniGosti(novi);
                        }} 
                        placeholder={t("novaRezervacija.prezimeKratko")} 
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="space-y-4 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("novaRezervacija.dodatno")}</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("novaRezervacija.nacinRezervacije")}</Label>
                <Select value={nacin} onValueChange={setNacin}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {NACINI.map((n) => (
                      <SelectItem key={n} value={String(n)}>{tDinamicki(`novaRezervacija.nacini.${n}`, String(n))}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>{t("novaRezervacija.popust")}</Label><Input type="number" min={0} max={100} value={popust === 0 ? "" : popust} onChange={(e) => setPopust(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} /></div>
              <div className="space-y-2 md:col-span-2"><Label>{t("novaRezervacija.zahtjevi")}</Label><Textarea rows={3} value={zahtjevi} onChange={(e) => setZahtjevi(e.target.value)} placeholder={t("novaRezervacija.zahtjeviPlaceholder")} /></div>
            </div>
          </Card>
        </div>

        <Card className="h-fit space-y-4 p-6 lg:sticky lg:top-24">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("novaRezervacija.pregled")}</h2>
          <div className="space-y-3 text-sm">
            <SumRow k={t("rezervacije.kolone.soba")} v={selected ? `${selected.brojSobe}` : "—"} />
            <SumRow k={t("novaRezervacija.cijenaNoc")} v={selected ? formatNovac(selected.cijenaPoNociBAM, 0) : "—"} />
            <SumRow k={t("novaRezervacija.nocenja")} v={String(nights)} />
            <SumRow k={t("novaRezervacija.popustKratko")} v={`${popust}%`} />
            <div className="my-2 border-t" />
            <div className="flex flex-wrap items-end justify-between gap-x-2">
              <span className="text-muted-foreground">{t("novaRezervacija.ukupno")}</span>
              <span className="whitespace-nowrap text-2xl font-semibold tracking-tight">{formatNovac(total)}</span>
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("novaRezervacija.potvrdi")}
          </Button>
          <Button type="button" variant="outline" className="w-full" onClick={() => navigate("/")}>{t("opste.odustani")}</Button>
        </Card>
      </form>
    </div>
  );
}

function SumRow({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><span className="text-muted-foreground">{k}</span><span className="font-medium">{v}</span></div>;
}
