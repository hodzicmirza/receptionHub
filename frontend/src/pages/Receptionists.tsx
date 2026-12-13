import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil, Plus, Power, Search, Trash2, UserCheck, UserX, Users } from "lucide-react";
import { StatCard } from "@/components/shared/StatCard";
import { useAllReceptionists, useCreateReceptionist, useUpdateReceptionist, useDeleteReceptionist } from "@/hooks/useReceptionists";
import { CreateReceptionistDto, ReceptionistDto, StaffRole, StaffRoleValues, normalizeRole } from "@/types/dtos/receptionist.dto";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";

type FormState = Partial<CreateReceptionistDto> & { receptionistId?: number };

export default function Receptionists() {
  const { t } = useI18n();
  const roleLabel = (p: StaffRole) => (p === StaffRole.Admin ? t("layout.role.Admin") : t("layout.role.Receptionist"));
  const { data: list = [], isLoading } = useAllReceptionists();
  const { mutate: create, isPending: isCreating } = useCreateReceptionist();
  const { mutate: update, isPending: isUpdating } = useUpdateReceptionist();
  const { mutate: remove, isPending: isDeleting } = useDeleteReceptionist();

  const [search, setSearch] = useState("");
  const [statusF, setStatusF] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>({});
  const [toDelete, setToDelete] = useState<ReceptionistDto | null>(null);

  const toggleStatus = (id: number, currentStatus: boolean) => {
    update({ receptionistId: id, updatedReceptionist: { isActive: !currentStatus } });
  };

  const filtered = useMemo(() => list.filter((r) => {
    const q = search.toLowerCase();
    if (q && !`${r.firstName} ${r.lastName} ${r.username}`.toLowerCase().includes(q)) return false;
    if (statusF === "active" && !r.isActive) return false;
    if (statusF === "inactive" && r.isActive) return false;
    return true;
  }), [list, search, statusF]);

  const openNew = () => { setForm({ role: StaffRoleValues.Receptionist }); setOpen(true); };
  const openEdit = (r: ReceptionistDto) => { setForm({ ...r, role: normalizeRole(r.role) }); setOpen(true); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.receptionistId) {
      const { receptionistId, password, username, ...dto } = form;
      update({ receptionistId, updatedReceptionist: dto });
      setOpen(false);
    } else {
      if (!form.firstName || !form.lastName || !form.username || !form.password) return;
      create(form as CreateReceptionistDto);
      setOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("staff.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("staff.subtitle")}</p>
        </div>
        <Button onClick={openNew}><Plus className="mr-2 h-4 w-4" /> {t("staff.new")}</Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label={t("staff.total")} value={list.length} icon={Users} />
        <StatCard label={t("staff.active")} value={list.filter((r) => r.isActive).length} icon={UserCheck} accent="success" />
        <StatCard label={t("staff.inactivePlural")} value={list.filter((r) => !r.isActive).length} icon={UserX} accent="destructive" />
        <StatCard label={t("staff.admins")} value={list.filter((r) => normalizeRole(r.role) === StaffRole.Admin).length} icon={UserCheck} accent="primary" />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder={t("staff.search")} className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={statusF} onValueChange={setStatusF}>
            <SelectTrigger className="w-[170px]"><SelectValue placeholder={t("common.status")} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.all")}</SelectItem>
              <SelectItem value="active">{t("staff.active")}</SelectItem>
              <SelectItem value="inactive">{t("staff.inactivePlural")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("staff.columns.firstName")}</TableHead>
                <TableHead>{t("staff.columns.username")}</TableHead>
                <TableHead>{t("staff.columns.email")}</TableHead>
                <TableHead>{t("staff.columns.role")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">{t("common.loading")}</TableCell></TableRow>}
              {!isLoading && filtered.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">{t("common.noResults")}</TableCell></TableRow>}
              {filtered.map((r) => (
                <TableRow key={r.receptionistId}>
                  <TableCell className="font-medium">{r.firstName} {r.lastName}</TableCell>
                  <TableCell className="text-muted-foreground">@{r.username}</TableCell>
                  <TableCell className="text-muted-foreground">{r.email || "—"}</TableCell>
                  <TableCell>{roleLabel(normalizeRole(r.role))}</TableCell>
                  <TableCell>
                    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
                      r.isActive ? "bg-success/10 text-success border-success/20" : "bg-muted text-muted-foreground border-border")}>
                      {r.isActive ? t("staff.isActive") : t("staff.inactive")}
                    </span>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(r)}><Pencil className="mr-2 h-4 w-4" /> {t("common.edit")}</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toggleStatus(r.receptionistId, r.isActive)}>
                          <Power className="mr-2 h-4 w-4" /> {r.isActive ? t("staff.deactivate") : t("staff.activate")}
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => setToDelete(r)}>
                          <Trash2 className="mr-2 h-4 w-4" /> {t("common.delete")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.receptionistId ? t("staff.editTitle") : t("staff.new")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>{t("staff.firstName")}</Label><Input value={form.firstName || ""} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required /></div>
              <div className="space-y-2"><Label>{t("staff.lastName")}</Label><Input value={form.lastName || ""} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required /></div>
            </div>
            {!form.receptionistId && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>{t("staff.username")}</Label><Input value={form.username || ""} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></div>
                <div className="space-y-2"><Label>{t("staff.password")}</Label><Input type="password" value={form.password || ""} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>{t("staff.email")}</Label><Input type="email" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="space-y-2"><Label>{t("staff.phone")}</Label><Input value={form.phoneNumber || ""} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} /></div>
            </div>
            <div className="space-y-2">
              <Label>{t("staff.role")}</Label>
              <Select value={form.role?.toString() || StaffRoleValues.Receptionist.toString()} onValueChange={(v) => setForm({ ...form, role: parseInt(v) as StaffRole })}>
                <SelectTrigger><SelectValue placeholder={t("staff.chooseRole")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={StaffRoleValues.Receptionist.toString()}>{t("layout.role.Receptionist")}</SelectItem>
                  <SelectItem value={StaffRoleValues.Admin.toString()}>{t("layout.role.Admin")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
              <Button type="submit" disabled={isCreating || isUpdating}>
                {(isCreating || isUpdating) ? t("staff.saving") : (form.receptionistId ? t("common.save") : t("staff.create"))}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("staff.deleteTitle", { firstName: `${toDelete?.firstName ?? ""} ${toDelete?.lastName ?? ""}`.trim() })}</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { if (toDelete) remove(toDelete.receptionistId); setToDelete(null); }}>
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
