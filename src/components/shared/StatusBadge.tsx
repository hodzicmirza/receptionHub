import { cn } from "@/lib/utils";
import { StatusSobe, StatusSobeLabel } from "@/types/soba.types";
import { StatusRezervacije, StatusRezervacijeLabel } from "@/types/rezervacija.types";

export function SobaStatusBadge({ status }: { status: StatusSobe }) {
  const map: Record<StatusSobe, string> = {
    [StatusSobe.Slobodna]: "bg-success/10 text-success border-success/20",
    [StatusSobe.Zauzeta]: "bg-destructive/10 text-destructive border-destructive/20",
    [StatusSobe.Ciscenje]: "bg-warning/10 text-warning-foreground border-warning/30",
    [StatusSobe.Rezervisana]: "bg-primary/10 text-primary border-primary/20",
    [StatusSobe.VanFunkcije]: "bg-muted text-muted-foreground border-border",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", map[status])}>
      {StatusSobeLabel[status]}
    </span>
  );
}

export function RezervacijaStatusBadge({ status }: { status: StatusRezervacije }) {
  const map: Record<StatusRezervacije, string> = {
    [StatusRezervacije.Potvrdjena]: "bg-success/10 text-success border-success/20",
    [StatusRezervacije.NaCekanju]: "bg-warning/10 text-warning-foreground border-warning/30",
    [StatusRezervacije.Otkazana]: "bg-destructive/10 text-destructive border-destructive/20",
    [StatusRezervacije.Zavrsena]: "bg-muted text-muted-foreground border-border",
    [StatusRezervacije.NijeSePojavio]: "bg-destructive/10 text-destructive border-destructive/20",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", map[status])}>
      {StatusRezervacijeLabel[status]}
    </span>
  );
}
