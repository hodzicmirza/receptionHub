import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { Loader2, RefreshCw, Key, Link as LinkIcon, Settings, BellRing } from "lucide-react";
import { useNotifications } from "@/contexts/NotificationContext";
import { Switch } from "@/components/ui/switch";
import api from "@/services/api";

export default function Postavke() {
  const { t } = useI18n();
  const { addNotification } = useNotifications();
  
  const [apiKey, setApiKey] = useState("");
  const [syncUrl, setSyncUrl] = useState("https://api.booking.com/v1/receptionhub/sync");
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [bookingEnabled, setBookingEnabled] = useState(false);

  // Load saved settings from localStorage and backend
  useEffect(() => {
    const savedKey = localStorage.getItem("booking_api_key");
    const savedUrl = localStorage.getItem("booking_sync_url");
    if (savedKey) setApiKey(savedKey);
    if (savedUrl) setSyncUrl(savedUrl);

    api.get("/Postavke/booking-status").then(res => {
      setBookingEnabled(res.data.enabled);
    }).catch(() => {
      console.warn("Ne mogu dohvatiti status booking-a");
    });
  }, []);

  const handleToggleBooking = async (checked: boolean) => {
    try {
      await api.post("/Postavke/toggle-booking", { enabled: checked });
      setBookingEnabled(checked);
      if (checked) {
        toast.success(t("postavke.poruke.ukljucena"));
      } else {
        toast.info(t("postavke.poruke.iskljucena"));
      }
    } catch (e) {
      toast.error(t("postavke.poruke.greskaStatus"));
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    
    setTimeout(() => {
      localStorage.setItem("booking_api_key", apiKey);
      localStorage.setItem("booking_sync_url", syncUrl);
      setIsSaving(false);
      toast.success(t("postavke.poruke.sacuvano"));
      
      addNotification(
        t("postavke.poruke.notifNaslov"),
        t("postavke.poruke.notifPoruka"),
        "info"
      );
    }, 800);
  };

  const handleSyncSimulate = () => {
    if (!apiKey) {
      toast.error(t("postavke.poruke.unesiKljuc"));
      return;
    }
    
    setIsSyncing(true);
    toast.info(t("postavke.poruke.uToku"));

    setTimeout(() => {
      setIsSyncing(false);
      toast.success(t("postavke.poruke.zavrseno"));
      
      // Simulate receiving a new reservation from Booking.com
      const randomRoom = [101, 102, 103, 104, 105][Math.floor(Math.random() * 5)];
      const names = ["Marcus Aurelius", "Lucius Vorenus", "Titus Pullo", "Atia of the Julii"];
      const randomName = names[Math.floor(Math.random() * names.length)];
      
      addNotification(
        t("postavke.poruke.novaNaslov"),
        t("postavke.poruke.novaPoruka", { gost: randomName, soba: randomRoom }),
        "booking"
      );
    }, 1500);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("postavke.naslov")}</h1>
        <p className="text-sm text-muted-foreground">{t("postavke.podnaslov")}</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="p-6 space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-gold/15 text-gold">
                <Settings className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-medium text-foreground">{t("postavke.bookingNaslov")}</h2>
                <p className="text-xs text-muted-foreground">{t("postavke.bookingOpis")}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2 bg-muted/30 px-3 py-1.5 rounded-md border">
              <Switch id="booking-enable" checked={bookingEnabled} onCheckedChange={handleToggleBooking} />
              <Label htmlFor="booking-enable" className="font-medium cursor-pointer">
                {bookingEnabled ? t("postavke.ukljuceno") : t("postavke.iskljuceno")}
              </Label>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="api-key" className="flex items-center gap-1.5">
                <Key className="h-3.5 w-3.5 text-muted-foreground" />
                {t("postavke.apiKljuc")}
              </Label>
              <Input
                id="api-key"
                type="password"
                placeholder={t("postavke.apiKljucPlaceholder")}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                required
              />
              <p className="text-[11px] text-muted-foreground">
                {t("postavke.apiKljucOpis")}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sync-url" className="flex items-center gap-1.5">
                <LinkIcon className="h-3.5 w-3.5 text-muted-foreground" />
                {t("postavke.syncUrl")}
              </Label>
              <Input
                id="sync-url"
                type="url"
                placeholder="https://api.booking.com/v1/sync..."
                value={syncUrl}
                onChange={(e) => setSyncUrl(e.target.value)}
                required
              />
              <p className="text-[11px] text-muted-foreground">
                {t("postavke.syncUrlOpis")}
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("postavke.sacuvaj")}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleSyncSimulate}
              disabled={isSyncing}
              className="border-gold/30 text-gold hover:bg-gold/10 hover:text-gold"
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
              {t("postavke.sinhronizuj")}
            </Button>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3 border-b pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-gold/15 text-gold">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-medium text-foreground">{t("postavke.statusNaslov")}</h2>
              <p className="text-xs text-muted-foreground">{t("postavke.statusOpis")}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="rounded-lg border p-3 bg-muted/40">
              <span className="text-xs text-muted-foreground uppercase tracking-wider">{t("postavke.kanal")}</span>
              <p className="mt-1 font-semibold text-foreground">Booking.com Channel API</p>
            </div>
            <div className="rounded-lg border p-3 bg-muted/40 flex flex-col">
              <span className="text-xs text-muted-foreground uppercase tracking-wider">{t("postavke.statusVeze")}</span>
              {bookingEnabled ? (
                 <p className="mt-1 font-semibold text-emerald-500 flex items-center gap-1">
                   <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> {t("postavke.povezano")}
                 </p>
              ) : (
                 <p className="mt-1 font-semibold text-muted-foreground flex items-center gap-1">
                   <span className="inline-block w-2 h-2 rounded-full bg-muted-foreground" /> {t("postavke.pauzirano")}
                 </p>
              )}
            </div>
          </div>
        </Card>
      </form>
    </div>
  );
}
