import { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Loader2, RefreshCw, Smartphone, Wifi } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { buildCaptureUrl, documentCaptureService } from "@/services/documentCaptureService";

const POLL_MS = 2000;

type State =
  | { kind: "creating" }
  | { kind: "ready"; token: string; url: string; expiresAt: number }
  | { kind: "noAddress"; token: string }
  | { kind: "expired" }
  | { kind: "error" };

/**
 * Shows a QR code that opens the phone camera page, waits for the photo and passes it on.
 */
export function DocumentCaptureDialog({
  open,
  onOpenChange,
  onCaptured,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCaptured: (image: string) => void;
}) {
  const { t, language } = useI18n();
  const [state, setState] = useState<State>({ kind: "creating" });
  const [now, setNow] = useState(Date.now());
  const tokenRef = useRef<string | null>(null);
  // Callbacks from the parent can change identity on every render; keep the latest in refs
  // so the polling loop is not restarted.
  const onCapturedRef = useRef(onCaptured);
  const onOpenChangeRef = useRef(onOpenChange);
  onCapturedRef.current = onCaptured;
  onOpenChangeRef.current = onOpenChange;

  const cancelCurrent = useCallback(() => {
    const token = tokenRef.current;
    tokenRef.current = null;
    if (token) documentCaptureService.cancel(token).catch(() => undefined);
  }, []);

  const createSession = useCallback(async () => {
    cancelCurrent();
    setState({ kind: "creating" });
    try {
      const session = await documentCaptureService.createSession();
      tokenRef.current = session.token;
      const url = buildCaptureUrl(session, language);
      setState(
        url
          ? { kind: "ready", token: session.token, url, expiresAt: new Date(session.expiresAt).getTime() }
          : { kind: "noAddress", token: session.token },
      );
    } catch {
      setState({ kind: "error" });
    }
  }, [cancelCurrent, language]);

  // A new session every time the dialog opens; cancel it when the dialog closes.
  useEffect(() => {
    if (!open) return;
    createSession();
    return cancelCurrent;
  }, [open, createSession, cancelCurrent]);

  // Wait for the photo from the phone.
  const token = state.kind === "ready" ? state.token : null;
  useEffect(() => {
    if (!open || !token) return;
    let stopped = false;
    const poll = async () => {
      try {
        const result = await documentCaptureService.getResult(token);
        if (stopped) return;
        if (result.status === "done") {
          tokenRef.current = null;
          onCapturedRef.current(result.image);
          toast.success(t("capture.received"));
          onOpenChangeRef.current(false);
        }
      } catch {
        if (!stopped) {
          tokenRef.current = null;
          setState({ kind: "expired" });
        }
      }
    };
    const id = window.setInterval(poll, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [open, token, t]);

  // Countdown
  useEffect(() => {
    if (!open || state.kind !== "ready") return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open, state.kind]);

  const minutesLeft = state.kind === "ready" ? Math.max(0, Math.ceil((state.expiresAt - now) / 60000)) : 0;
  useEffect(() => {
    if (state.kind === "ready" && state.expiresAt <= now) setState({ kind: "expired" });
  }, [state, now]);

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("capture.linkCopied"));
    } catch {
      /* clipboard can be unavailable over plain HTTP */
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="min-w-0">
          <DialogTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-primary" /> {t("capture.dialogTitle")}
          </DialogTitle>
          <DialogDescription>{t("capture.dialogDescription")}</DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 flex-col items-center gap-4 py-2">
          {state.kind === "creating" && (
            <div className="flex h-[240px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          )}

          {state.kind === "ready" && (
            <>
              <div className="rounded-lg bg-white p-4" data-testid="capture-qr">
                <QRCodeSVG value={state.url} size={208} level="M" />
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> {t("capture.waiting")}
              </div>
              <p className="text-xs text-muted-foreground">{t("capture.expiresIn", { minutes: minutesLeft })}</p>
              <div className="flex w-full min-w-0 items-center gap-2 rounded-md border bg-muted/40 px-3 py-2">
                <code className="min-w-0 flex-1 truncate text-xs" data-testid="capture-url">{state.url}</code>
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => copyLink(state.url)} aria-label={t("capture.copyLink")}>
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </>
          )}

          {state.kind === "noAddress" && (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm">{t("capture.localhostWarning")}</p>
          )}

          {(state.kind === "expired" || state.kind === "error") && (
            <div className="flex h-[200px] flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-muted-foreground">
                {state.kind === "expired" ? t("capture.expired") : t("capture.createError")}
              </p>
              <Button type="button" variant="outline" onClick={createSession}>
                <RefreshCw className="mr-2 h-4 w-4" /> {t("capture.newCode")}
              </Button>
            </div>
          )}

          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Wifi className="h-3.5 w-3.5" /> {t("capture.sameNetwork")}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
