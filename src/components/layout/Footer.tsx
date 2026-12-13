import { useI18n } from "@/i18n";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="border-t px-6 py-4 text-center text-xs text-muted-foreground">
      {t("layout.footer")} · © {new Date().getFullYear()}
    </footer>
  );
}
