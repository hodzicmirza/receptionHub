import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Camera, CheckCircle2, Loader2, RotateCcw, Send, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { phoneCaptureApi } from "@/services/documentCaptureService";

/** Longest side of the photo sent to the computer: readable for an ID document, small enough for mobile data. */
const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.85;

type Step = "checking" | "ready" | "preview" | "sending" | "sent" | "invalid";

/** Scales the photo down and converts it to a JPEG data URL (also removes EXIF data such as location). */
async function toJpegDataUrl(file: File): Promise<string> {
  let source: CanvasImageSource;
  let width: number;
  let height: number;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    source = bitmap;
    width = bitmap.width;
    height = bitmap.height;
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      source = img;
      width = img.naturalWidth;
      height = img.naturalHeight;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

/**
 * Public page opened on the receptionist's phone from the QR code: takes a photo of the
 * guest's document and sends it to the computer. No sign-in; the link's token is single-use.
 */
export default function DocumentCapture() {
  const { token = "" } = useParams();
  const [params] = useSearchParams();
  const { t, language, setLanguage } = useI18n();
  const [step, setStep] = useState<Step>("checking");
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  // Use the language of the computer that created the link.
  useEffect(() => {
    const lang = params.get("lang");
    if ((lang === "bs" || lang === "en") && lang !== language) setLanguage(lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.title = `${t("capture.pageTitle")} · ReceptionHub`;
  }, [t, language]);

  useEffect(() => {
    let cancelled = false;
    phoneCaptureApi
      .status(token, language)
      .then(async (res) => {
        if (cancelled) return;
        const body = res.ok ? await res.json() : null;
        setStep(body?.status === "waiting" ? "ready" : "invalid");
      })
      .catch(() => !cancelled && setStep("invalid"));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const openCamera = () => {
    setError(null);
    cameraInput.current?.click();
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      setPhoto(await toJpegDataUrl(file));
      setStep("preview");
    } catch {
      setError(t("capture.processError"));
    } finally {
      if (cameraInput.current) cameraInput.current.value = "";
    }
  };

  const send = async () => {
    if (!photo) return;
    setStep("sending");
    setError(null);
    try {
      const res = await phoneCaptureApi.upload(token, photo, language);
      if (res.ok) {
        setStep("sent");
        setPhoto(null);
        return;
      }
      if (res.status === 404 || res.status === 409) {
        setStep("invalid");
        return;
      }
      const body = await res.json().catch(() => null);
      setError(body?.message ?? t("capture.uploadError"));
      setStep("preview");
    } catch {
      setError(t("capture.uploadError"));
      setStep("preview");
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      <header className="border-b px-5 py-4">
        <h1 className="text-xl font-semibold tracking-tight">{t("capture.pageTitle")}</h1>
        <p className="text-xs text-muted-foreground">{t("capture.pageSubtitle")}</p>
      </header>

      <main className="flex flex-1 flex-col gap-5 px-5 py-6">
        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          data-testid="camera-input"
          onChange={(e) => onFile(e.target.files?.[0])}
        />

        {step === "checking" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="text-sm">{t("capture.checking")}</p>
          </div>
        )}

        {step === "invalid" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <XCircle className="h-12 w-12 text-destructive" />
            <p className="text-lg font-medium">{t("capture.invalidLink")}</p>
            <p className="text-sm text-muted-foreground">{t("capture.invalidLinkHint")}</p>
          </div>
        )}

        {step === "sent" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center" data-testid="capture-sent">
            <CheckCircle2 className="h-14 w-14 text-success" />
            <p className="text-lg font-medium">{t("capture.sent")}</p>
            <p className="text-sm text-muted-foreground">{t("capture.sentHint")}</p>
          </div>
        )}

        {step === "ready" && (
          <div className="flex flex-1 flex-col justify-between gap-6">
            <p className="text-sm text-muted-foreground leading-relaxed">{t("capture.instructions")}</p>
            <div className="flex flex-1 items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/30">
              <Camera className="h-16 w-16 text-muted-foreground/50" />
            </div>
            <Button size="lg" className="h-14 text-base" onClick={openCamera}>
              <Camera className="mr-2 h-5 w-5" /> {t("capture.takePhoto")}
            </Button>
          </div>
        )}

        {(step === "preview" || step === "sending") && photo && (
          <div className="flex flex-1 flex-col gap-4">
            <img src={photo} alt={t("capture.pageTitle")} className="w-full rounded-xl border object-contain max-h-[60dvh]" data-testid="capture-preview" />
            <div className="mt-auto grid grid-cols-2 gap-3">
              <Button size="lg" variant="outline" className="h-14" onClick={openCamera} disabled={step === "sending"}>
                <RotateCcw className="mr-2 h-5 w-5" /> {t("capture.retake")}
              </Button>
              <Button size="lg" className="h-14" onClick={send} disabled={step === "sending"}>
                {step === "sending" ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Send className="mr-2 h-5 w-5" />}
                {step === "sending" ? t("capture.sending") : t("capture.send")}
              </Button>
            </div>
          </div>
        )}

        {error && <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm">{error}</p>}
      </main>
    </div>
  );
}
