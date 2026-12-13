import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SobaStatusBadge } from "@/components/shared/StatusBadge";
import { BedDouble, Users, Coins } from "lucide-react";
import { SobaDto } from "@/types/dtos/soba.dto";
import { formatNovac, tDinamicki, useI18n } from "@/i18n";

export function SobaDetaljiDialog({ soba, open, onOpenChange }: { soba: SobaDto | null; open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t } = useI18n();
  if (!soba) return null;

  const amenities: Array<[string, boolean]> = (
    ["imaTv", "imaWiFi", "imaKlimu", "imaMiniBar", "imaPogledNaGrad", "imaRadniSto", "imaFen", "imaPeglu", "imaKupatilo", "imaTus"] as const
  ).map((k) => [tDinamicki(`sobe.sadrzaj.${k}`, k), !!soba[k]]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            {t("sobe.soba", { broj: soba.brojSobe })}
            <SobaStatusBadge status={soba.status} />
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border p-3">
              <Users className="h-4 w-4 text-muted-foreground" />
              <p className="mt-1 text-xs text-muted-foreground">{t("sobe.kolone.gostiju")}</p>
              <p className="font-semibold">{soba.maksimalnoGostiju}</p>
            </div>
            <div className="rounded-lg border p-3">
              <BedDouble className="h-4 w-4 text-muted-foreground" />
              <p className="mt-1 text-xs text-muted-foreground">{t("sobe.kolone.kreveta")}</p>
              <p className="font-semibold">{soba.brojKreveta}</p>
            </div>
            <div className="rounded-lg border p-3">
              <Coins className="h-4 w-4 text-muted-foreground" />
              <p className="mt-1 text-xs text-muted-foreground">{t("sobe.kolone.cijena")}</p>
              <p className="font-semibold">{formatNovac(soba.cijenaPoNociBAM)}</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t("sobe.kolone.tip")}</p>
            <p>{tDinamicki(`statusi.tipSobe.${soba.tipSobe}`)}</p>
          </div>
          {soba.opis && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t("sobe.forma.opisPolje")}</p>
              <p className="text-sm">{soba.opis}</p>
            </div>
          )}
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t("sobe.forma.sadrzaji")}</p>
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
