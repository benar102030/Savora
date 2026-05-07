import { AdminLayout } from "@/components/layout/admin-layout";
import { useListEmployees, getListEmployeesQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Plus,
  Edit2,
  Trash2,
  Key,
  Users,
  UserCheck,
  ShieldCheck,
  ChefHat,
  Phone,
  UserRound,
  CircleOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/hooks/use-language";

type EmployeeRole = "admin" | "kitchen" | "waiter";

interface EmployeeFormData {
  name: string;
  role: EmployeeRole;
  phone: string;
  isActive: boolean;
  username: string;
  password: string;
}

export default function EmployeesPage() {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { data: employees, isLoading } = useListEmployees();
  const employeeList = (employees as Record<string, unknown>[] | undefined) ?? [];

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const emptyForm: EmployeeFormData = {
    name: "",
    role: "waiter",
    phone: "",
    isActive: true,
    username: "",
    password: "",
  };
  const [formData, setFormData] = useState<EmployeeFormData>(emptyForm);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() });
  const apiBase = import.meta.env.BASE_URL.replace(/\/$/, "");

  const handleOpenNew = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (employee: Record<string, unknown>) => {
    setFormData({
      name: String(employee.name || ""),
      role: (employee.role as EmployeeRole) || "waiter",
      phone: String(employee.phone || ""),
      isActive: Boolean(employee.isActive ?? true),
      username: String(employee.username || ""),
      password: "",
    });
    setEditingId(Number(employee.id));
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        name: formData.name,
        role: formData.role,
        phone: formData.phone,
        isActive: formData.isActive,
        username: formData.username || undefined,
        password: formData.password || undefined,
      };
      const url = editingId ? `${apiBase}/api/employees/${editingId}` : `${apiBase}/api/employees`;
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        invalidate();
        setIsDialogOpen(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (id: number, val: boolean) => {
    await fetch(`${apiBase}/api/employees/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: val }),
    });
    invalidate();
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t("Delete") + "?")) return;
    await fetch(`${apiBase}/api/employees/${id}`, { method: "DELETE" });
    invalidate();
  };

  const getRoleLabel = (role: string) => {
    if (role === "admin") return t("Admin");
    if (role === "kitchen") return t("Kitchen Staff");
    return t("Waiter");
  };

  const getRoleBadgeColor = (role: string) => {
    if (role === "admin") return "bg-violet-500/10 text-violet-600 border-violet-500/20 dark:text-violet-300";
    if (role === "kitchen") return "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-300";
    return "bg-sky-500/10 text-sky-700 border-sky-500/20 dark:text-sky-300";
  };

  const getRoleIcon = (role: string) => {
    if (role === "admin") return ShieldCheck;
    if (role === "kitchen") return ChefHat;
    return UserRound;
  };

  const stats = useMemo(() => {
    const total = employeeList.length;
    const active = employeeList.filter(employee => Boolean(employee.isActive)).length;
    const admins = employeeList.filter(employee => employee.role === "admin").length;
    const kitchen = employeeList.filter(employee => employee.role === "kitchen").length;

    return [
      { label: t("Employees"), value: total, icon: Users, tone: "text-slate-700 dark:text-slate-200", bg: "bg-slate-500/10" },
      { label: t("Active"), value: active, icon: UserCheck, tone: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-500/10" },
      { label: t("Admin"), value: admins, icon: ShieldCheck, tone: "text-violet-700 dark:text-violet-300", bg: "bg-violet-500/10" },
      { label: t("Kitchen Staff"), value: kitchen, icon: ChefHat, tone: "text-amber-700 dark:text-amber-300", bg: "bg-amber-500/10" },
    ];
  }, [employeeList, t]);

  return (
    <AdminLayout>
      <div className="space-y-6 animate-slide-up">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Users className="h-3.5 w-3.5" />
              {t("Employees")}
            </div>
            <h2 className="text-3xl font-bold tracking-tight">{t("Employees")}</h2>
          </div>
          <Button className="h-11 self-start sm:self-auto" onClick={handleOpenNew} data-testid="btn-new-employee">
            <Plus className="me-2 h-4 w-4" /> {t("Add Employee")}
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(stat => (
            <div key={stat.label} className="rounded-xl border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="mt-1 text-2xl font-extrabold">{stat.value}</p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${stat.bg}`}>
                  <stat.icon className={`h-5 w-5 ${stat.tone}`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
            <div className="border-b px-5 py-4">
              <h3 className="font-semibold">{t("Employees")}</h3>
            </div>

            <div className="hidden overflow-x-auto lg:block">
              <Table className="min-w-[920px] table-fixed">
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="w-[260px] px-5 py-4 font-semibold">{t("Name")}</TableHead>
                    <TableHead className="w-[160px] px-4 py-4 text-center font-semibold">{t("Role")}</TableHead>
                    <TableHead className="w-[190px] px-4 py-4 font-semibold">{t("Username")}</TableHead>
                    <TableHead className="w-[180px] px-4 py-4 font-semibold">{t("Phone")}</TableHead>
                    <TableHead className="w-[120px] px-4 py-4 text-center font-semibold">{t("Active")}</TableHead>
                    <TableHead className="w-[140px] px-4 py-4 text-center font-semibold">{t("Actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 4 }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell colSpan={6} className="px-5 py-3">
                          <Skeleton className="h-12 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : employeeList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">{t("No data")}</TableCell>
                    </TableRow>
                  ) : (
                    employeeList.map(employee => {
                      const RoleIcon = getRoleIcon(String(employee.role));
                      return (
                        <TableRow key={String(employee.id)} className="hover:bg-muted/35">
                          <TableCell className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <span className="text-sm font-bold">{String(employee.name || "?").slice(0, 1).toUpperCase()}</span>
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-semibold">{String(employee.name)}</p>
                                <p className="text-xs text-muted-foreground">ID {String(employee.id)}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="px-4 py-4 text-center">
                            <Badge variant="outline" className={`gap-1.5 rounded-md ${getRoleBadgeColor(String(employee.role))}`}>
                              <RoleIcon className="h-3.5 w-3.5" />
                              {getRoleLabel(String(employee.role))}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-4 py-4">
                            {employee.username ? (
                              <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                                <Key className="h-3.5 w-3.5" />
                                {String(employee.username)}
                              </span>
                            ) : (
                              <span className="text-sm text-muted-foreground opacity-50">-</span>
                            )}
                          </TableCell>
                          <TableCell className="px-4 py-4 text-muted-foreground">{String(employee.phone || "-")}</TableCell>
                          <TableCell className="px-4 py-4">
                            <div className="flex justify-center">
                              <Switch
                                checked={Boolean(employee.isActive)}
                                onCheckedChange={(val) => handleToggleActive(Number(employee.id), val)}
                              />
                            </div>
                          </TableCell>
                          <TableCell className="px-4 py-4">
                            <div className="flex justify-center gap-1">
                              <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(employee)} aria-label={t("Edit")}>
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => handleDelete(Number(employee.id))} aria-label={t("Delete")}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="grid gap-3 p-4 lg:hidden">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-32 w-full rounded-xl" />)
              ) : employeeList.length === 0 ? (
                <div className="py-10 text-center text-muted-foreground">{t("No data")}</div>
              ) : (
                employeeList.map(employee => {
                  const RoleIcon = getRoleIcon(String(employee.role));
                  return (
                    <div key={String(employee.id)} className="rounded-xl border bg-background p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <span className="text-sm font-bold">{String(employee.name || "?").slice(0, 1).toUpperCase()}</span>
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{String(employee.name)}</p>
                            <Badge variant="outline" className={`mt-1 gap-1.5 rounded-md ${getRoleBadgeColor(String(employee.role))}`}>
                              <RoleIcon className="h-3.5 w-3.5" />
                              {getRoleLabel(String(employee.role))}
                            </Badge>
                          </div>
                        </div>
                        <Switch
                          checked={Boolean(employee.isActive)}
                          onCheckedChange={(val) => handleToggleActive(Number(employee.id), val)}
                        />
                      </div>
                      <div className="mt-4 grid gap-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Key className="h-4 w-4" />
                          <span className="truncate">{String(employee.username || "-")}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4" />
                          <span className="truncate">{String(employee.phone || "-")}</span>
                        </div>
                      </div>
                      <div className="mt-4 flex gap-2">
                        <Button variant="secondary" size="sm" className="flex-1" onClick={() => handleOpenEdit(employee)}>
                          <Edit2 className="me-2 h-4 w-4" />
                          {t("Edit")}
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => handleDelete(Number(employee.id))}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">{t("Active")}</h3>
                <p className="text-sm text-muted-foreground">{stats[1]?.value ?? 0} / {stats[0]?.value ?? 0}</p>
              </div>
            </div>
            <div className="space-y-3">
              {employeeList.slice(0, 5).map(employee => {
                const active = Boolean(employee.isActive);
                return (
                  <div key={String(employee.id)} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{String(employee.name)}</p>
                      <p className="text-xs text-muted-foreground">{getRoleLabel(String(employee.role))}</p>
                    </div>
                    {active ? (
                      <UserCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <CircleOff className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                  </div>
                );
              })}
              {!isLoading && employeeList.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">{t("No data")}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{editingId ? t("Edit Employee") : t("Add Employee")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("Name")}</Label>
                <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t("Phone")}</Label>
                <Input value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t("Role")}</Label>
              <Select value={formData.role} onValueChange={(v) => setFormData({ ...formData, role: v as EmployeeRole })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">{t("Admin")}</SelectItem>
                  <SelectItem value="kitchen">{t("Kitchen Staff")}</SelectItem>
                  <SelectItem value="waiter">{t("Waiter")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-xl border bg-muted/30 p-4">
              <p className="mb-3 flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Key className="h-4 w-4" />
                {t("Login Credentials")}
              </p>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>{t("Username")}</Label>
                  <Input
                    value={formData.username}
                    onChange={e => setFormData({ ...formData, username: e.target.value })}
                    placeholder={t("Enter username")}
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("Password")}</Label>
                  <Input
                    type="password"
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    placeholder={editingId ? t("Password (leave blank to keep)") : t("Enter password")}
                    autoComplete="new-password"
                  />
                </div>
              </div>
            </div>

            <Button className="w-full" onClick={handleSave} disabled={saving}>
              {saving ? t("Loading...") : t("Save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
