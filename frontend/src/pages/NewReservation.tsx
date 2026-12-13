import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAllRooms } from "@/hooks/useRooms";
import { useCreateReservation, useReservationById, useAvailableRooms } from "@/hooks/useReservations";
import { useCreateGuest, useGuestById, useSearchGuests, useUpdateGuest } from "@/hooks/useGuests";
import { BookingChannel } from "@/types/dtos/reservation.dto";
import { RoomStatus } from "@/types/dtos/room.dto";
import { GuestType } from "@/types/dtos/guest.dto";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, Search, X, Star } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { formatMoney, tDynamic, useI18n } from "@/i18n";
import { DOCUMENT_TYPES, COUNTRIES } from "@/lib/constants";
import { DocumentImageField } from "@/components/shared/DocumentImageField";

const BOOKING_CHANNELS = [BookingChannel.Direct, BookingChannel.Phone, BookingChannel.Email, BookingChannel.BookingCom];

export default function NewReservation() {
  const { t } = useI18n();
  const { data: rooms = [] } = useAllRooms();
  const { mutate: createReservation, isPending: isCreatePending } = useCreateReservation();
  const { mutate: createGuest, isPending: isGuestPending } = useCreateGuest();
  const { mutateAsync: updateGuest } = useUpdateGuest();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const repeatId = searchParams.get("repeatId");

  const [roomId, setRoomId] = useState<string>("");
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
  // Local date (toISOString is UTC - after midnight it would show yesterday's date)
  const localDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return localDate(d); };
  const today = localDate(new Date());
  const [arrivalDate, setArrivalDate] = useState(today);
  const [departureDate, setDepartureDate] = useState(addDays(today, 1));
  const [adults, setAdults] = useState<number | string>(1);
  const [children, setChildren] = useState<number | string>(0);
  const [discount, setDiscount] = useState(0);
  const [channel, setChannel] = useState<string>(String(BookingChannel.Direct));
  const [specialRequests, setSpecialRequests] = useState("");

  const [companions, setCompanions] = useState<{firstName: string, lastName: string}[]>([]);
  const totalGuests = (Number(adults) || 0) + (Number(children) || 0);

  useEffect(() => {
    if (totalGuests > 1) {
      const current = [...companions];
      while(current.length < totalGuests - 1) current.push({ firstName: "", lastName: "" });
      if(current.length > totalGuests - 1) current.length = totalGuests - 1;
      setCompanions(current);
    } else {
      setCompanions([]);
    }
  }, [totalGuests]);

  // Guest search and selection
  const guestIdParam = searchParams.get("guestId");
  const [selectedGuestId, setSelectedGuestId] = useState<number | null>(guestIdParam ? Number(guestIdParam) : null);
  const [guestSearch, setGuestSearch] = useState("");

  const { data: repeatReservation } = useReservationById(repeatId ? Number(repeatId) : 0);
  const { data: selectedGuest } = useGuestById(selectedGuestId || 0);
  const { data: guestResults = [], isLoading: isLoadingGuests } = useSearchGuests(guestSearch);

  // 1. Prefill data if duplicating/repeating reservation
  useEffect(() => {
    if (repeatReservation) {
      setRoomId(String(repeatReservation.roomId));
      setAdults(repeatReservation.adults);
      setChildren(repeatReservation.children);
      setDiscount(repeatReservation.discount ?? 0);
      setChannel(String(repeatReservation.bookingChannel));
      setSpecialRequests(repeatReservation.specialRequests ?? "");
      
      const mainGuest = repeatReservation.guests?.find(g => g.isMainGuest);
      if (mainGuest) {
        setSelectedGuestId(mainGuest.guestId);
        if (mainGuest.guestFirstName) {
          setGuestSearch(mainGuest.guestFirstName);
        }
      }
    }
  }, [repeatReservation]);

  // 2. Prefill guest details if guest selected from history
  useEffect(() => {
    if (selectedGuest) {
      setGuestType(selectedGuest.guestType || GuestType.Individual);
      setFirstName(selectedGuest.firstName || "");
      setLastName(selectedGuest.lastName || "");
      setCompanyName(selectedGuest.companyName || "");
      setContactPerson(selectedGuest.contactPerson || "");
      setEmail(selectedGuest.email || "");
      setPhone(selectedGuest.phoneNumber || "");
      setCountry(selectedGuest.country || "");
      setIsVip(!!selectedGuest.isVip);
      if (!guestSearch) {
        setGuestSearch(selectedGuest.guestType === GuestType.Company ? selectedGuest.companyName || "" : `${selectedGuest.firstName || ""} ${selectedGuest.lastName || ""}`.trim());
      }
    }
  }, [selectedGuest]);

  // Rooms that are FREE for the whole period and fit the number of guests (checked by the backend)
  const { data: available = [], isFetching: isLoadingAvailable } = useAvailableRooms(arrivalDate, departureDate, Math.max(1, totalGuests));
  const selected = rooms.find((s) => String(s.roomId) === roomId);
  const selectedAvailable = available.some((s) => String(s.roomId) === roomId);

  // If the selected room is no longer free for the new dates/guest count - clear the selection
  useEffect(() => {
    if (roomId && !isLoadingAvailable && available.length >= 0 && !selectedAvailable && departureDate > arrivalDate) {
      setRoomId("");
    }
  }, [available, isLoadingAvailable]); // eslint-disable-line react-hooks/exhaustive-deps

  // Departure must be at least one day after arrival
  useEffect(() => {
    if (departureDate <= arrivalDate) setDepartureDate(addDays(arrivalDate, 1));
  }, [arrivalDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const nights = useMemo(() => {
    const d1 = new Date(arrivalDate).getTime();
    const d2 = new Date(departureDate).getTime();
    const n = Math.round((d2 - d1) / 86400000);
    return Math.max(0, n);
  }, [arrivalDate, departureDate]);

  const total = selected && nights > 0 ? selected.pricePerNightBam * nights * (1 - discount / 100) : 0;

  const isPending = isCreatePending || isGuestPending;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !selectedAvailable) { toast.error(t("newReservation.errors.chooseRoom")); return; }
    if (discount < 0 || discount > 100) { toast.error(t("newReservation.errors.discount")); return; }
    if (nights <= 0) { toast.error(t("newReservation.errors.dates")); return; }
    if (guestType === GuestType.Individual && !firstName.trim()) { toast.error(t("newReservation.errors.firstName")); return; }
    if (guestType === GuestType.Company && !companyName.trim()) { toast.error(t("newReservation.errors.company")); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast.error(t("newReservation.errors.email")); return; }

    if (!phone && !email) {
      toast.error(t("newReservation.errors.contact"));
      return;
    }
    
    if (!selectedGuestId) {
      if (!documentType) { toast.error(t("newReservation.errors.documentType")); return; }
      if (!documentImage) { toast.error(t("newReservation.errors.documentImage")); return; }
    }

    const handleSaveReservation = async (guestId: number) => {
      // Companions are sent with the reservation - the backend creates them in the same transaction
      const companionPayload = companions
        .filter((dg) => dg.firstName.trim())
        .map((dg) => ({ firstName: dg.firstName.trim(), lastName: dg.lastName.trim() || undefined }));

      createReservation(
        {
          roomId: selected.roomId,
          arrivalDate,
          departureDate,
          adults: Number(adults) || 1,
          children: Number(children) || 0,
          pricePerNight: selected.pricePerNightBam,
          discount: discount > 0 ? discount : undefined,
          bookingChannel: Number(channel) as BookingChannel,
          specialRequests: specialRequests || undefined,
          documentImage: documentImage || undefined,
          guestIds: [guestId],
          mainGuestId: guestId,
          companions: companionPayload.length ? companionPayload : undefined,
        },
        {
          onSuccess: () => navigate("/reservations"),
        }
      );
    };

    if (selectedGuestId) {
      updateGuest({
        id: selectedGuestId,
        dto: {
          firstName: guestType === GuestType.Individual ? firstName.trim() : undefined,
          lastName: guestType === GuestType.Individual ? (lastName.trim() || undefined) : undefined,
          companyName: guestType === GuestType.Company ? companyName.trim() : undefined,
          contactPerson: guestType === GuestType.Company ? (contactPerson.trim() || undefined) : undefined,
          email: email || undefined,
          phoneNumber: phone || undefined,
          country: country || undefined,
          documentImage: documentImage || undefined,
          isVip: isVip,
        }
      }).then(() => {
        handleSaveReservation(selectedGuestId);
      }).catch((err) => {
        toast.error(t("newReservation.errors.updateGuest"));
      });
    } else {
      createGuest(
        {
          guestType: guestType,
          firstName: guestType === GuestType.Individual ? firstName.trim() : undefined,
          lastName: guestType === GuestType.Individual ? (lastName.trim() || undefined) : undefined,
          companyName: guestType === GuestType.Company ? companyName.trim() : undefined,
          contactPerson: guestType === GuestType.Company ? (contactPerson.trim() || undefined) : undefined,
          email: email || undefined,
          phoneNumber: phone || undefined,
          country: country || undefined,
          documentType: documentType,
          documentImage: documentImage,
          isVip: isVip,
        },
        {
          onSuccess: (newGuest) => {
            handleSaveReservation(newGuest.guestId);
          },
          onError: (error) => toast.error(error.message || t("messages.errorGuestCreate")),
        }
      );
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("newReservation.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("newReservation.subtitle")}</p>
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="space-y-4 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("newReservation.roomAndDates")}</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <Label>{t("newReservation.room")}</Label>
                <Select value={roomId} onValueChange={setRoomId}>
                  <SelectTrigger>
                    <SelectValue placeholder={isLoadingAvailable ? t("newReservation.checking") : available.length ? t("newReservation.chooseRoom", { number: available.length }) : t("newReservation.noRooms")} />
                  </SelectTrigger>
                  <SelectContent>
                    {available.map((s) => (
                      <SelectItem key={s.roomId} value={String(s.roomId)}>
                        {t("newReservation.roomItem", { number: s.roomNumber })} · {s.shortDescription || s.description || t("newReservation.upToGuests", { number: s.maxGuests })} · {t("newReservation.perNight", { price: formatMoney(s.pricePerNightBam, 0) })}
                        {s.status === RoomStatus.Cleaning ? t("newReservation.beingCleaned") : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">{t("newReservation.roomNote", { number: Math.max(1, totalGuests) })}</p>
              </div>
              <div className="space-y-2"><Label>{t("newReservation.arrivalDate")}</Label><Input type="date" value={arrivalDate} onChange={(e) => setArrivalDate(e.target.value)} min={today} /></div>
              <div className="space-y-2"><Label>{t("newReservation.departureDate")}</Label><Input type="date" value={departureDate} onChange={(e) => setDepartureDate(e.target.value)} min={addDays(arrivalDate, 1)} /></div>
              <div className="space-y-2"><Label>{t("newReservation.adults")}</Label><Input type="number" min={1} max={10} value={adults} onChange={(e) => setAdults(e.target.value === "" ? "" : Number(e.target.value).toString())} /></div>
              <div className="space-y-2"><Label>{t("newReservation.children")}</Label><Input type="number" min={0} max={5} value={children} onChange={(e) => setChildren(e.target.value === "" ? "" : Number(e.target.value).toString())} /></div>
            </div>
          </Card>

          <Card className="space-y-4 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("newReservation.guest")}</h2>
            
            {/* Quick search of existing guests (history) */}
            <div className="space-y-2 relative">
              <Label>{t("newReservation.searchHistory")}</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t("newReservation.searchPlaceholder")}
                  className="pl-9 pr-9"
                  value={guestSearch}
                  onChange={(e) => {
                    setGuestSearch(e.target.value);
                    if (!e.target.value) {
                      setSelectedGuestId(null);
                      setGuestType(GuestType.Individual);
                      setFirstName("");
                      setLastName("");
                      setCompanyName("");
                      setContactPerson("");
                      setEmail("");
                      setPhone("");
                    }
                  }}
                />
                {guestSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setGuestSearch("");
                      setSelectedGuestId(null);
                      setGuestType(GuestType.Individual);
                      setFirstName("");
                      setLastName("");
                      setCompanyName("");
                      setContactPerson("");
                      setEmail("");
                      setPhone("");
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              
              {/* Search results */}
              {guestSearch.length >= 2 && !selectedGuestId && (
                <div className="absolute z-10 w-full mt-1 max-h-60 overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
                  {isLoadingGuests && <div className="p-2 text-sm text-muted-foreground">{t("newReservation.searching")}</div>}
                  {!isLoadingGuests && guestResults.length === 0 && (
                    <div className="p-2 text-sm text-muted-foreground">{t("newReservation.noGuests")}</div>
                  )}
                  {!isLoadingGuests && guestResults.map((g) => (
                    <button
                      key={g.guestId}
                      type="button"
                      className="w-full text-left rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
                      onClick={() => {
                        setSelectedGuestId(g.guestId);
                        setGuestType(g.guestType || GuestType.Individual);
                        setFirstName(g.firstName || "");
                        setLastName(g.lastName || "");
                        setCompanyName(g.companyName || "");
                        setContactPerson(g.contactPerson || "");
                        setEmail(g.email || "");
                        setPhone(g.phoneNumber || "");
                        const display = g.guestType === GuestType.Company ? g.companyName : `${g.firstName} ${g.lastName || ""}`.trim();
                        setGuestSearch(display || "");
                      }}
                    >
                      <div className="font-medium">{g.guestType === GuestType.Company ? g.companyName : `${g.firstName} ${g.lastName || ""}`.trim()}</div>
                      <div className="text-xs text-muted-foreground">
                        {g.phoneNumber && t("newReservation.tel", { number: g.phoneNumber })} {g.email && t("newReservation.emailX", { email: g.email })}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedGuestId && (
              <div className="rounded-md bg-primary/10 border border-primary/20 px-3 py-2 text-xs text-primary flex items-center justify-between">
                <span>{t("newReservation.selectedGuest", { id: selectedGuestId })}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-auto p-1 text-xs hover:bg-primary/20"
                  onClick={() => {
                    setSelectedGuestId(null);
                    setGuestSearch("");
                    setGuestType(GuestType.Individual);
                    setFirstName("");
                    setLastName("");
                    setCompanyName("");
                    setContactPerson("");
                    setEmail("");
                    setPhone("");
                  }}
                >
                  {t("newReservation.changeNew")}
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <Label>{t("guestFields.guestType")}</Label>
                <Select value={String(guestType)} onValueChange={(val) => setGuestType(Number(val))} disabled={!!selectedGuestId}>
                  <SelectTrigger><SelectValue placeholder={t("guestFields.chooseGuestType")} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={String(GuestType.Individual)}>{t("guestFields.individual")}</SelectItem>
                    <SelectItem value={String(GuestType.Company)}>{t("guestFields.company")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {guestType === GuestType.Individual ? (
                <>
                  <div className="space-y-2">
                    <Label>{t("guestFields.firstName")}</Label>
                    <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} required placeholder={t("guestFields.firstNamePlaceholder")} disabled={!!selectedGuestId} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("guestFields.lastName")}</Label>
                    <Input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder={t("guestFields.lastNamePlaceholder")} disabled={!!selectedGuestId} />
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label>{t("guestFields.companyName")}</Label>
                    <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required placeholder={t("guestFields.companyNamePlaceholder")} disabled={!!selectedGuestId} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("guestFields.contactPerson")}</Label>
                    <Input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder={t("guestFields.contactPersonPlaceholder")} disabled={!!selectedGuestId} />
                  </div>
                </>
              )}
              <div className="space-y-2">
                <Label>{t("guestFields.email")}</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("guestFields.emailPlaceholder")} disabled={!!selectedGuestId} />
              </div>
              <div className="space-y-2">
                <Label>{t("guestFields.phone")}</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+387 61 xxx xxx" disabled={!!selectedGuestId} />
              </div>
              <div className="space-y-2">
                <Label>{t("guestFields.country")}</Label>
                <Select value={country} onValueChange={setCountry} disabled={!!selectedGuestId}>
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
                <Select value={documentType} onValueChange={setDocumentType} disabled={!!selectedGuestId}>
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
                <DocumentImageField value={documentImage} onChange={setDocumentImage} disabled={!!selectedGuestId} />
              </div>
            </div>
            
            <div className="flex items-center space-x-2 pt-2 border-t mt-4">
              <Switch checked={isVip} onCheckedChange={setIsVip} />
              <Label className="flex items-center gap-2 cursor-pointer font-medium text-gold" onClick={() => setIsVip(!isVip)}>
                <Star className="h-4 w-4 fill-gold text-gold" /> {t("guestFields.isVip")}
              </Label>
            </div>
            
            <p className="text-xs text-muted-foreground mt-4">{t("newReservation.requiredDocument")}</p>
          </Card>

          {companions.length > 0 && (
            <Card className="space-y-4 p-6 bg-muted/30">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("newReservation.companions", { number: companions.length })}</h2>
              <div className="space-y-4">
                {companions.map((dg, idx) => (
                  <div key={idx} className="grid grid-cols-2 gap-4 border-b pb-4 last:border-0 last:pb-0">
                    <div className="space-y-2">
                      <Label>{t("newReservation.firstNameCompanion", { number: idx + 1 })}</Label>
                      <Input 
                        value={dg.firstName} 
                        onChange={(e) => {
                          const updated = [...companions];
                          updated[idx].firstName = e.target.value;
                          setCompanions(updated);
                        }} 
                        placeholder={t("newReservation.firstNameShort")} 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t("newReservation.lastNameCompanion", { number: idx + 1 })}</Label>
                      <Input 
                        value={dg.lastName} 
                        onChange={(e) => {
                          const updated = [...companions];
                          updated[idx].lastName = e.target.value;
                          setCompanions(updated);
                        }} 
                        placeholder={t("newReservation.lastNameShort")} 
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="space-y-4 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("newReservation.extraInfo")}</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("newReservation.bookingChannel")}</Label>
                <Select value={channel} onValueChange={setChannel}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {BOOKING_CHANNELS.map((n) => (
                      <SelectItem key={n} value={String(n)}>{tDynamic(`newReservation.channels.${n}`, String(n))}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>{t("newReservation.discount")}</Label><Input type="number" min={0} max={100} value={discount === 0 ? "" : discount} onChange={(e) => setDiscount(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} /></div>
              <div className="space-y-2 md:col-span-2"><Label>{t("newReservation.specialRequests")}</Label><Textarea rows={3} value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} placeholder={t("newReservation.specialRequestsPlaceholder")} /></div>
            </div>
          </Card>
        </div>

        <Card className="h-fit space-y-4 p-6 lg:sticky lg:top-24">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("newReservation.overview")}</h2>
          <div className="space-y-3 text-sm">
            <SumRow k={t("reservations.columns.room")} v={selected ? `${selected.roomNumber}` : "—"} />
            <SumRow k={t("newReservation.pricePerNight")} v={selected ? formatMoney(selected.pricePerNightBam, 0) : "—"} />
            <SumRow k={t("newReservation.nights")} v={String(nights)} />
            <SumRow k={t("newReservation.discountShort")} v={`${discount}%`} />
            <div className="my-2 border-t" />
            <div className="flex flex-wrap items-end justify-between gap-x-2">
              <span className="text-muted-foreground">{t("newReservation.total")}</span>
              <span className="whitespace-nowrap text-2xl font-semibold tracking-tight">{formatMoney(total)}</span>
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("newReservation.confirm")}
          </Button>
          <Button type="button" variant="outline" className="w-full" onClick={() => navigate("/")}>{t("common.cancel")}</Button>
        </Card>
      </form>
    </div>
  );
}

function SumRow({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><span className="text-muted-foreground">{k}</span><span className="font-medium">{v}</span></div>;
}
