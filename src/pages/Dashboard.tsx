import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/shared/StatCard";
import { Calendar, Coins, Hotel, Plus, TrendingUp, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useSobe } from "@/hooks/useSobe";
import { useRezervacije } from "@/hooks/useRezervacije";
import { StatusSobe } from "@/types/soba.types";
import { StatusRezervacije } from "@/types/rezervacija.types";
import { RezervacijaStatusBadge } from "@/components/shared/StatusBadge";
import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const chartData = Array.from({ length: 12 }).map((_, i) => ({
  mjesec: ["Jan","Feb","Mar","Apr","Maj","Jun","Jul","Avg","Sep","Okt","Nov","Dec"][i],
  posjete: 40 + Math.round(Math.sin(i / 2) * 20) + i * 6,
  prihod: 1800 + Math.round(Math.cos(i / 2) * 500) + i * 180,
}));

export default function Dashboard() {
  const { user } = useAuth();
  const { data: sobe = [] } = useSobe();
  const { data: rezervacije = [] } = useRezervacije();

  const prihod = rezervacije
    .filter((r) => r.status !== StatusRezervacije.Otkazana)
    .reduce((a, r) => a + r.ukupnaCijena, 0);
  const aktivni = rezervacije.filter((r) => r.status === StatusRezervacije.Potvrdjena).length;
  const slobodne = sobe.filter((s) => s.status === StatusSobe.Slobodna).length;
  const zauzetost = sobe.length ? Math.round(((sobe.length - slobodne) / sobe.length) * 100) : 0;

  const recent = [...rezervacije].slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[10px] uppercase tracking-[0.28em] text-gold">ReceptionHub · Pregled</p>
          <h1 className="font-serif-display text-3xl font-semibold tracking-tight">Dobrodošli, {user?.ime}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Evo sofisticiranog pregleda aktivnosti u hotelu danas</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline"><Link to="/sobe"><Hotel className="mr-2 h-4 w-4" /> Sobe</Link></Button>
          <Button asChild><Link to="/rezervacije/nova"><Plus className="mr-2 h-4 w-4" /> Nova rezervacija</Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Ukupni prihod" value={`${prihod.toFixed(0)} BAM`} icon={Coins} accent="primary" trend="+12.4% u odnosu na prošli mjesec" />
        <StatCard label="Aktivne rezervacije" value={aktivni} icon={Calendar} accent="success" hint={`od ukupno ${rezervacije.length}`} />
        <StatCard label="Slobodne sobe" value={`${slobodne} / ${sobe.length}`} icon={Hotel} accent="primary" hint="trenutno dostupno" />
        <StatCard label="Zauzetost" value={`${zauzetost}%`} icon={TrendingUp} accent="warning" hint="prosjek posljednjih 7 dana" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="p-6 xl:col-span-2">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="text-base font-semibold">Posjete tokom godine</h2>
              <p className="text-xs text-muted-foreground">Broj posjetitelja po mjesecima</p>
            </div>
            <Users className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorP" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="mjesec" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="posjete" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#colorP)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold">Nedavne rezervacije</h2>
            <p className="text-xs text-muted-foreground">Posljednjih 5</p>
          </div>
          <div className="space-y-3">
            {recent.map((r) => (
              <div key={r.idRezervacije} className="flex items-start justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{r.imeGlavnogGosta}</p>
                  <p className="text-xs text-muted-foreground">Soba {r.brojSobe} · {r.datumDolaska}</p>
                </div>
                <RezervacijaStatusBadge status={r.status} />
              </div>
            ))}
            {recent.length === 0 && <p className="text-sm text-muted-foreground">Nema rezervacija</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}
