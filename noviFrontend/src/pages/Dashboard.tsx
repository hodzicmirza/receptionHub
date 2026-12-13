import { useCurrentUser } from "@/hooks/useAuth";
import { useDashboardStatistika } from "@/hooks/useStatistika";
import { usePrijaviGosta, useOdjaviGosta } from "@/hooks/useRezervacije";
import { StatCard } from "@/components/shared/StatCard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BedDouble, Calendar, Coins, Hotel, LogIn, LogOut, Plus, TrendingUp, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DnevnaStavka } from "@/types/dtos/statistika.dto";
import { formatNovac, t as tGlobal, useI18n } from "@/i18n";

const km = (v: number) => formatNovac(Math.round(v), 0);

// Backend šalje kratke nazive mjeseci na bosanskom; pretvaramo ih u naziv na trenutnom jeziku
const BS_MJESECI = ["Jan", "Feb", "Mar", "Apr", "Maj", "Jun", "Jul", "Avg", "Sep", "Okt", "Nov", "Dec"];
const nazivMjeseca = (bs: string) => {
  const i = BS_MJESECI.indexOf(bs);
  return i >= 0 ? tGlobal("dashboard.mjeseci").split(",")[i] : bs;
};

function ListaDana({
  naslov,
  opis,
  stavke,
  prazno,
  akcija,
  ikona: Ikona,
  pending,
  onAkcija,
}: {
  naslov: string;
  opis: string;
  stavke: DnevnaStavka[];
  prazno: string;
  akcija: string;
  ikona: React.ComponentType<{ className?: string }>;
  pending: boolean;
  onAkcija: (id: number) => void;
}) {
  const { t } = useI18n();
  return (
    <Card className="p-6">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-base font-semibold">{naslov}</h2>
          <p className="text-xs text-muted-foreground">{opis}</p>
        </div>
        <Badge variant="secondary">{stavke.length}</Badge>
      </div>
      <div className="space-y-2">
        {stavke.length === 0 ? (
          <p className="text-sm text-muted-foreground">{prazno}</p>
        ) : (
          stavke.map((s) => (
            <div key={s.idRezervacije} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {s.gost || t("dashboard.nepoznatGost")}
                  {s.kasni && <span className="ml-2 text-xs font-normal text-destructive">{t("dashboard.kasni")}</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("dashboard.soba", { broj: s.brojSobe })} · {s.gostiju} {s.gostiju === 1 ? t("dashboard.gost") : t("dashboard.gostiju")} · {s.brojRezervacije}
                </p>
              </div>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => onAkcija(s.idRezervacije)}>
                <Ikona className="mr-1.5 h-3.5 w-3.5" />
                {akcija}
              </Button>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const { data: user } = useCurrentUser();
  const { t } = useI18n();
  const { data: stat, isLoading, isError } = useDashboardStatistika();
  const prijavi = usePrijaviGosta();
  const odjavi = useOdjaviGosta();

  const prihod = stat?.prihodOvajMjesec ?? 0;
  const prosli = stat?.prihodProsliMjesec ?? 0;
  const promjena = prosli > 0 ? ((prihod - prosli) / prosli) * 100 : null;
  const grafik = (stat?.mjesecno ?? []).map((m) => ({ ...m, oznaka: `${nazivMjeseca(m.mjesec)} ${String(m.godina).slice(2)}` }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[10px] uppercase tracking-[0.28em] text-primary">{t("dashboard.oznaka")}</p>
          <h1 className="text-3xl font-semibold tracking-tight">{t("dashboard.dobrodosli", { ime: `${user?.ime || t("dashboard.recepcioner")} ${user?.prezime || ""}`.trim() })}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("dashboard.podnaslov")}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline"><Link to="/sobe"><Hotel className="mr-2 h-4 w-4" /> {t("layout.nav.sobe")}</Link></Button>
          <Button asChild><Link to="/rezervacije/nova"><Plus className="mr-2 h-4 w-4" /> {t("layout.nav.novaRezervacija")}</Link></Button>
        </div>
      </div>

      {isError && (
        <Card className="border-destructive/40 p-4 text-sm text-destructive">{t("dashboard.statistikaNedostupna")}</Card>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("dashboard.prihodOvajMjesec")}
          value={isLoading ? "…" : km(prihod)}
          icon={Coins}
          accent="primary"
          trend={promjena !== null ? t("dashboard.uOdnosuNaProsli", { promjena: `${promjena >= 0 ? "+" : ""}${promjena.toFixed(1)}` }) : undefined}
          trendNegativan={promjena !== null && promjena < 0}
          hint={promjena === null ? t("dashboard.nocenja", { broj: stat?.nocenjaOvajMjesec ?? 0 }) : undefined}
        />
        <StatCard
          label={t("dashboard.gostiUHotelu")}
          value={isLoading ? "…" : stat?.gostijuUHotelu ?? 0}
          icon={Users}
          accent="success"
          hint={t("dashboard.dolasciOdlasci", { dolasci: stat?.dolasci.length ?? 0, odlasci: stat?.odlasci.length ?? 0 })}
        />
        <StatCard
          label={t("dashboard.slobodneSobe")}
          value={isLoading ? "…" : `${stat?.sobe.slobodne ?? 0} / ${stat?.sobe.ukupno ?? 0}`}
          icon={BedDouble}
          accent="primary"
          hint={
            stat
              ? t("dashboard.naCiscenju", { broj: stat.sobe.ciscenje }) + (stat.sobe.kvar ? t("dashboard.uKvaru", { broj: stat.sobe.kvar }) : "")
              : undefined
          }
        />
        <StatCard
          label={t("dashboard.zauzetostNocas")}
          value={isLoading ? "…" : `${stat?.zauzetostNocas ?? 0}%`}
          icon={TrendingUp}
          accent="warning"
          hint={stat ? t("dashboard.odSobaUFunkciji", { zauzete: stat.zauzeteNocas, ukupno: stat.sobe.uFunkciji }) : undefined}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ListaDana
          naslov={t("dashboard.dolasciNaslov")}
          opis={t("dashboard.dolasciOpis")}
          stavke={stat?.dolasci ?? []}
          prazno={t("dashboard.nemaDolazaka")}
          akcija={t("dashboard.checkIn")}
          ikona={LogIn}
          pending={prijavi.isPending}
          onAkcija={(id) => prijavi.mutate(id)}
        />
        <ListaDana
          naslov={t("dashboard.odlasciNaslov")}
          opis={t("dashboard.odlasciOpis")}
          stavke={stat?.odlasci ?? []}
          prazno={t("dashboard.nemaOdlazaka")}
          akcija={t("dashboard.checkOut")}
          ikona={LogOut}
          pending={odjavi.isPending}
          onAkcija={(id) => odjavi.mutate(id)}
        />
      </div>

      <Card className="p-6">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-base font-semibold">{t("dashboard.grafNaslov")}</h2>
            <p className="text-xs text-muted-foreground">{t("dashboard.grafOpis")}</p>
          </div>
          <Calendar className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={grafik}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="oznaka" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip
                cursor={{ fill: "hsl(var(--muted))", opacity: 0.4 }}
                contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                formatter={(v: number, naziv: string) => (naziv === "nocenja" ? [v, t("dashboard.nocenjaSerija")] : [v, naziv])}
                labelFormatter={(l, p) => {
                  const d = p?.[0]?.payload;
                  return d ? t("dashboard.tooltip", { mjesec: l, prihod: km(d.prihod), zauzetost: d.zauzetost }) : l;
                }}
              />
              <Bar dataKey="nocenja" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
