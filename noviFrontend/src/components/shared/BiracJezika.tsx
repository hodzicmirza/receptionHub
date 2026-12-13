import { useQueryClient } from "@tanstack/react-query";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Jezik, useI18n } from "@/i18n";

export function BiracJezika({ className }: { className?: string }) {
  const { jezik, setJezik, t } = useI18n();
  const queryClient = useQueryClient();

  const promijeni = (j: string) => {
    if (j === jezik) return;
    setJezik(j as Jezik);
    // Podaci s backend tekstovima (notifikacije, poruke) se ponovo dohvataju na novom jeziku
    queryClient.invalidateQueries();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className={className} aria-label={t("opste.jezik")}>
          <Languages className="mr-1.5 h-4 w-4" />
          <span className="text-xs font-semibold uppercase">{jezik}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuRadioGroup value={jezik} onValueChange={promijeni}>
          <DropdownMenuRadioItem value="bs">{t("opste.bosanski")}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="en">{t("opste.engleski")}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
