import { Soba, TipSobeLabel } from "@/types/soba.types";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SobaStatusBadge } from "@/components/shared/StatusBadge";
import { BedDouble, Users, Coins } from "lucide-react";

export function SobaDetaljiDialog({ soba, open, onOpenChange }: { soba: Soba | null; open: boolean; onOpenChange: (v: boolean) => void }) {
  if (!soba) return null;
  const amenities = [
    ["TV", soba.imaTv], ["WiFi", soba.imaWiFi], ["Klima", soba.imaKlimu], ["Mini-bar", soba.imaMiniBar],
    ["Pogled na grad", soba.imaPogledNaGrad], ["Radni sto", soba.imaRadniSto], ["Fen", soba.imaFen],
    ["Pegla", soba.imaPeglu], ["Kupatilo", soba.imaKupatilo], ["Tuš", soba.imaTus],
  ] as const;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            Soba {soba.brojSobe}
            <SobaStatusBadge status={soba.status} />
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border p-3">
              <Users className="h-4 w-4 text-muted-foreground" />
              <p className="mt-1 text-xs text-muted-foreground">Gostiju</p>
              <p className="font-semibold">{soba.maksimalnoGostiju}</p>
            </div>
            <div className="rounded-lg border p-3">
              <BedDouble className="h-4 w-4 text-muted-foreground" />
              <p className="mt-1 text-xs text-muted-foreground">Kreveta</p>
              <p className="font-semibold">{soba.brojKreveta}</p>
            </div>
            <div className="rounded-lg border p-3">
              <Coins className="h-4 w-4 text-muted-foreground" />
              <p className="mt-1 text-xs text-muted-foreground">Cijena</p>
              <p className="font-semibold">{soba.cijenaPoNociBAM} BAM</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Tip</p>
            <p>{TipSobeLabel[soba.tipSobe]}</p>
          </div>
          {soba.opis && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Opis</p>
              <p className="text-sm">{soba.opis}</p>
            </div>
          )}
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Sadržaji</p>
            <div className="flex flex-wrap gap-2">
              {amenities.filter(([, v]) => v).map(([k]) => (
                <span key={k} className="rounded-full border bg-muted px-2.5 py-1 text-xs">{k}</span>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
