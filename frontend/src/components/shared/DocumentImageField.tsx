import { useRef, useState } from "react";
import { FileText, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n";
import { DocumentCaptureDialog } from "./DocumentCaptureDialog";

/**
 * Document scan field: upload a file, or take a photo with a phone via QR code.
 * The value is a data URL (image or PDF).
 */
export function DocumentImageField({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (dataUrl: string) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const [captureOpen, setCaptureOpen] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const clear = () => {
    onChange("");
    if (fileInput.current) fileInput.current.value = "";
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Input
          ref={fileInput}
          type="file"
          accept="image/*,application/pdf"
          disabled={disabled}
          className="min-w-[200px] flex-1"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return onChange("");
            const reader = new FileReader();
            reader.onloadend = () => onChange(reader.result as string);
            reader.readAsDataURL(file);
          }}
        />
        <Button type="button" variant="outline" disabled={disabled} onClick={() => setCaptureOpen(true)} className="flex-1 sm:flex-none">
          <Smartphone className="mr-2 h-4 w-4" /> {t("capture.scanWithPhone")}
        </Button>
      </div>

      {value && !disabled && (
        <div className="relative inline-flex items-center gap-2 rounded-md border bg-muted/30 p-1.5" data-testid="document-preview">
          {value.startsWith("data:image/") ? (
            <img src={value} alt={t("guestFields.documentImage")} className="h-20 max-w-[160px] rounded object-contain" />
          ) : (
            <span className="flex items-center gap-1 px-2 text-xs text-muted-foreground">
              <FileText className="h-4 w-4" /> PDF
            </span>
          )}
          <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={clear} aria-label={t("common.delete")}>
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      <DocumentCaptureDialog
        open={captureOpen}
        onOpenChange={setCaptureOpen}
        onCaptured={(image) => {
          if (fileInput.current) fileInput.current.value = "";
          onChange(image);
        }}
      />
    </div>
  );
}
