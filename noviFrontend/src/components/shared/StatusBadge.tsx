import { cn } from "@/lib/utils";
import { StatusSobe } from "@/types/dtos/soba.dto";
import { StatusRezervacije } from "@/types/dtos/rezervacija.dto";
import { tDinamicki, useI18n } from "@/i18n";

export function SobaStatusBadge({ status }: { status: StatusSobe }) {
  useI18n();
  const map: Record<StatusSobe, string> = {
    [StatusSobe.Slobodna]: "bg-success/10 text-success border-success/20",
    [StatusSobe.Zauzeta]: "bg-destructive/10 text-destructive border-destructive/20",
    [StatusSobe.Ciscenje]: "bg-warning/15 text-warning border-warning/40",
    [StatusSobe.Rezervisana]: "bg-primary/10 text-primary border-primary/20",
    [StatusSobe.Kvar]: "bg-muted text-muted-foreground border-border",
  };

  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", map[status] ?? "bg-muted text-muted-foreground border-border")}>
      {tDinamicki(`statusi.soba.${status}`, String(status))}
    </span>
  );
}

export function RezervacijaStatusBadge({ status, datumDolaska, datumOdlaska }: { status: StatusRezervacije, datumDolaska?: string, datumOdlaska?: string }) {
  const { t } = useI18n();
  let isOngoing = false;
  if (datumDolaska && datumOdlaska && (status === StatusRezervacije.Potvrdjena || status === StatusRezervacije.Prijavljena)) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dDolazak = new Date(datumDolaska);
    dDolazak.setHours(0, 0, 0, 0);
    const dOdlazak = new Date(datumOdlaska);
    // dOdlazak is naturally 11:00 AM local time based on backend logic
    
    if (today >= dDolazak && today <= dOdlazak) {
      isOngoing = true;
    }
  }

  const map: Record<StatusRezervacije, string> = {
    [StatusRezervacije.Potvrdjena]: "bg-success/10 text-success border-success/20",
    [StatusRezervacije.Prijavljena]: "bg-primary/10 text-primary border-primary/20",
    [StatusRezervacije.Odjavljena]: "bg-muted text-muted-foreground border-border",
    [StatusRezervacije.Otkazana]: "bg-destructive/10 text-destructive border-destructive/20",
    [StatusRezervacije.NijeSePojavio]: "bg-destructive/10 text-destructive border-destructive/20",
  };

  const badgeClass = isOngoing 
    ? "bg-blue-500/10 text-blue-500 border-blue-500/20" 
    : (map[status] ?? "bg-muted text-muted-foreground border-border");
    
  const label = isOngoing ? t("statusi.uToku") : tDinamicki(`statusi.rezervacija.${status}`, String(status));

  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", badgeClass)}>
      {label}
    </span>
  );
}
