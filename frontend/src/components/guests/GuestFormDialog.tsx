import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Star, Loader2 } from "lucide-react";
import { GuestType } from "@/types/dtos/guest.dto";
import { useCreateGuest } from "@/hooks/useGuests";
import { toast } from "sonner";
import { tDynamic, useI18n } from "@/i18n";
import { DOCUMENT_TYPES, COUNTRIES } from "@/lib/constants";
import { DocumentImageField } from "@/components/shared/DocumentImageField";

export function GuestFormDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (o: boolean) => void }) {
  const { mutate: createGuest, isPending } = useCreateGuest();
  const { t } = useI18n();

  const [guestType, setGuestType] = useState<GuestType>(GuestType.Individual);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [documentType, setDocumentType] = useState("");
  const [documentImage, setDocumentImage] = useState("");
  const [isVip, setIsVip] = useState(false);

  const resetForm = () => {
    setGuestType(GuestType.Individual);
    setFirstName(""); setLastName(""); setCompanyName(""); setContactPerson("");
    setEmail(""); setPhone(""); setCountry(""); setDocumentType(""); setDocumentImage(""); setIsVip(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (guestType === GuestType.Individual && !firstName.trim()) return toast.error(t("guests.errors.firstName"));
    if (guestType === GuestType.Company && !companyName.trim()) return toast.error(t("guests.errors.company"));
    if (!phone && !email) return toast.error(t("guests.errors.contact"));
    if (!documentType) return toast.error(t("guests.errors.documentType"));
    if (!documentImage) return toast.error(t("guests.errors.documentImage"));

    createGuest({
      guestType,
      firstName: guestType === GuestType.Individual ? firstName.trim() : undefined,
      lastName: guestType === GuestType.Individual ? (lastName.trim() || undefined) : undefined,
      companyName: guestType === GuestType.Company ? companyName.trim() : undefined,
      contactPerson: guestType === GuestType.Company ? (contactPerson.trim() || undefined) : undefined,
      email: email || undefined,
      phoneNumber: phone || undefined,
      country: country || undefined,
      documentType,
      documentImage,
      isVip: isVip
    }, {
      onSuccess: () => {
        toast.success(t("messages.guestCreated"));
        resetForm();
        onOpenChange(false);
      },
      onError: (err) => toast.error(err.message || t("messages.errorGuestCreate"))
    });
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { if (!val) resetForm(); onOpenChange(val); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("guests.newGuest")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label>{t("guestFields.guestType")}</Label>
              <Select value={String(guestType)} onValueChange={(v) => setGuestType(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={String(GuestType.Individual)}>{t("statuses.guestType.1")}</SelectItem>
                  <SelectItem value={String(GuestType.Company)}>{t("statuses.guestType.2")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {guestType === GuestType.Individual ? (
              <>
                <div className="space-y-2">
                  <Label>{t("guestFields.firstName")}</Label>
                  <Input value={firstName} onChange={e => setFirstName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>{t("guestFields.lastName")}</Label>
                  <Input value={lastName} onChange={e => setLastName(e.target.value)} />
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>{t("guestFields.companyName")}</Label>
                  <Input value={companyName} onChange={e => setCompanyName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>{t("guestFields.contactPerson")}</Label>
                  <Input value={contactPerson} onChange={e => setContactPerson(e.target.value)} />
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label>{t("guestFields.email")}</Label>
              <Input type="email" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("guestFields.phone")}</Label>
              <Input type="tel" value={phone} onChange={e => setPhone(e.target.value)} />
            </div>
            
            <div className="space-y-2">
              <Label>{t("guestFields.country")}</Label>
              <Select value={country} onValueChange={setCountry}>
                <SelectTrigger><SelectValue placeholder={t("guestFields.chooseCountry")} /></SelectTrigger>
                <SelectContent>
                  {COUNTRIES.map((d) => (
                    <SelectItem key={d} value={d}>{tDynamic(`guestFields.countries.${d}`, d)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t("guestFields.documentType")}</Label>
              <Select value={documentType} onValueChange={setDocumentType}>
                <SelectTrigger><SelectValue placeholder={t("guestFields.chooseType")} /></SelectTrigger>
                <SelectContent>
                  {DOCUMENT_TYPES.map((d) => (
                    <SelectItem key={d} value={d}>{tDynamic(`guestFields.documents.${d}`, d)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("guestFields.documentImage")}</Label>
              <DocumentImageField value={documentImage} onChange={setDocumentImage} />
            </div>
          </div>

          <div className="flex items-center space-x-2 pt-2 border-t mt-4">
            <Switch checked={isVip} onCheckedChange={setIsVip} />
            <Label className="flex items-center gap-2 cursor-pointer font-medium text-gold" onClick={() => setIsVip(!isVip)}>
              <Star className="h-4 w-4 fill-gold text-gold" /> {t("guestFields.isVip")}
            </Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("guests.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
