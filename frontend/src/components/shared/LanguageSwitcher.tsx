import { useQueryClient } from "@tanstack/react-query";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Language, useI18n } from "@/i18n";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { language, setLanguage, t } = useI18n();
  const queryClient = useQueryClient();

  const change = (j: string) => {
    if (j === language) return;
    setLanguage(j as Language);
    // Data with backend texts (notifications, messages) is refetched in the new language
    queryClient.invalidateQueries();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className={className} aria-label={t("common.language")}>
          <Languages className="mr-1.5 h-4 w-4" />
          <span className="text-xs font-semibold uppercase">{language}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuRadioGroup value={language} onValueChange={change}>
          <DropdownMenuRadioItem value="bs">{t("common.bosnian")}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="en">{t("common.english")}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
