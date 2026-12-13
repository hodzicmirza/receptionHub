import { useCurrentUser } from "@/hooks/useAuth";
import { useDashboardStats } from "@/hooks/useStats";
import { useCheckInGuest, useCheckOutGuest } from "@/hooks/useReservations";
import { StatCard } from "@/components/shared/StatCard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BedDouble, Calendar, Coins, Hotel, LogIn, LogOut, Plus, TrendingUp, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DailyItem } from "@/types/dtos/stats.dto";
import { formatMoney, t as tGlobal, useI18n } from "@/i18n";

const km = (v: number) => formatMoney(Math.round(v), 0);

// The backend sends short month names; convert them to the current language
const BS_MONTHS = ["Jan", "Feb", "Mar", "Apr", "Maj", "Jun", "Jul", "Avg", "Sep", "Okt", "Nov", "Dec"];
const monthName = (bs: string) => {
  const and = BS_MONTHS.indexOf(bs);
  return and >= 0 ? tGlobal("dashboard.months").split(",")[and] : bs;
};

function DayList({
  title,
  description,
  items,
  empty,
  action,
  icon: Icon,
  pending,
  onAction,
}: {
  title: string;
  description: string;
  items: DailyItem[];
  empty: string;
  action: string;
  icon: React.ComponentType<{ className?: string }>;
  pending: boolean;
  onAction: (id: number) => void;
}) {
  const { t } = useI18n();
  return (
    <Card className="p-6">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <Badge variant="secondary">{items.length}</Badge>
      </div>
      <div className="space-y-2">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{empty}</p>
        ) : (
          items.map((s) => (
            <div key={s.reservationId} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {s.guest || t("dashboard.unknownGuest")}
                  {s.isLate && <span className="ml-2 text-xs font-normal text-destructive">{t("dashboard.isLate")}</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("dashboard.room", { number: s.roomNumber })} · {s.guests} {s.guests === 1 ? t("dashboard.guest") : t("dashboard.guests")} · {s.reservationNumber}
                </p>
              </div>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => onAction(s.reservationId)}>
                <Icon className="mr-1.5 h-3.5 w-3.5" />
                {action}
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
  const { data: stat, isLoading, isError } = useDashboardStats();
  const checkIn = useCheckInGuest();
  const checkOut = useCheckOutGuest();

  const revenue = stat?.revenueThisMonth ?? 0;
  const last = stat?.revenueLastMonth ?? 0;
  const change = last > 0 ? ((revenue - last) / last) * 100 : null;
  const chart = (stat?.monthly ?? []).map((m) => ({ ...m, label: `${monthName(m.month)} ${String(m.year).slice(2)}` }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[10px] uppercase tracking-[0.28em] text-primary">{t("dashboard.label")}</p>
          <h1 className="text-3xl font-semibold tracking-tight">{t("dashboard.welcome", { firstName: `${user?.firstName || t("dashboard.receptionist")} ${user?.lastName || ""}`.trim() })}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("dashboard.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline"><Link to="/rooms"><Hotel className="mr-2 h-4 w-4" /> {t("layout.nav.rooms")}</Link></Button>
          <Button asChild><Link to="/reservations/new"><Plus className="mr-2 h-4 w-4" /> {t("layout.nav.newReservation")}</Link></Button>
        </div>
      </div>

      {isError && (
        <Card className="border-destructive/40 p-4 text-sm text-destructive">{t("dashboard.statsUnavailable")}</Card>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("dashboard.revenueThisMonth")}
          value={isLoading ? "…" : km(revenue)}
          icon={Coins}
          accent="primary"
          trend={change !== null ? t("dashboard.vsLast", { change: `${change >= 0 ? "+" : ""}${change.toFixed(1)}` }) : undefined}
          trendNegative={change !== null && change < 0}
          hint={change === null ? t("dashboard.nights", { number: stat?.nightsThisMonth ?? 0 }) : undefined}
        />
        <StatCard
          label={t("dashboard.guestsInHotel")}
          value={isLoading ? "…" : stat?.guestsInHotel ?? 0}
          icon={Users}
          accent="success"
          hint={t("dashboard.arrivalsDepartures", { arrivals: stat?.arrivals.length ?? 0, departures: stat?.departures.length ?? 0 })}
        />
        <StatCard
          label={t("dashboard.freeRooms")}
          value={isLoading ? "…" : `${stat?.rooms.free ?? 0} / ${stat?.rooms.total ?? 0}`}
          icon={BedDouble}
          accent="primary"
          hint={
            stat
              ? t("dashboard.beingCleaned", { number: stat.rooms.cleaning }) + (stat.rooms.outOfOrder ? t("dashboard.outOfOrder", { number: stat.rooms.outOfOrder }) : "")
              : undefined
          }
        />
        <StatCard
          label={t("dashboard.occupancyTonight")}
          value={isLoading ? "…" : `${stat?.occupancyTonight ?? 0}%`}
          icon={TrendingUp}
          accent="warning"
          hint={stat ? t("dashboard.ofRoomsInService", { occupied: stat.occupiedTonight, total: stat.rooms.inFunction }) : undefined}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <DayList
          title={t("dashboard.arrivalsTitle")}
          description={t("dashboard.arrivalsDescription")}
          items={stat?.arrivals ?? []}
          empty={t("dashboard.noArrivals")}
          action={t("dashboard.checkIn")}
          icon={LogIn}
          pending={checkIn.isPending}
          onAction={(id) => checkIn.mutate(id)}
        />
        <DayList
          title={t("dashboard.departuresTitle")}
          description={t("dashboard.departuresDescription")}
          items={stat?.departures ?? []}
          empty={t("dashboard.noDepartures")}
          action={t("dashboard.checkOut")}
          icon={LogOut}
          pending={checkOut.isPending}
          onAction={(id) => checkOut.mutate(id)}
        />
      </div>

      <Card className="p-6">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-base font-semibold">{t("dashboard.chartTitle")}</h2>
            <p className="text-xs text-muted-foreground">{t("dashboard.chartDescription")}</p>
          </div>
          <Calendar className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip
                cursor={{ fill: "hsl(var(--muted))", opacity: 0.4 }}
                contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                formatter={(v: number, name: string) => (name === "nights" ? [v, t("dashboard.nightsSeries")] : [v, name])}
                labelFormatter={(l, p) => {
                  const d = p?.[0]?.payload;
                  return d ? t("dashboard.tooltip", { month: l, revenue: km(d.revenue), occupancy: d.occupancy }) : l;
                }}
              />
              <Bar dataKey="nights" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
