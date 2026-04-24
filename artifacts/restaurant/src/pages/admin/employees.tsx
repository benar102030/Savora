import { AdminLayout } from "@/components/layout/admin-layout";
import { useListEmployees, getListEmployeesQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit2, Trash2, Key } from "lucide-react";
import { useState } from "react";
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

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const emptyForm: EmployeeFormData = {
    name: "", role: "waiter", phone: "", isActive: true, username: "", password: ""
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
      const url = editingId
        ? `${apiBase}/api/employees/${editingId}`
        : `${apiBase}/api/employees`;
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
    if (role === "admin") return "bg-purple-100 text-purple-700 border-purple-200";
    if (role === "kitchen") return "bg-orange-100 text-orange-700 border-orange-200";
    return "bg-blue-100 text-blue-700 border-blue-200";
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold tracking-tight">{t("Employees")}</h2>
        <Button onClick={handleOpenNew} data-testid="btn-new-employee">
          <Plus className="me-2 h-4 w-4" /> {t("Add Employee")}
        </Button>
      </div>

      <div className="bg-card border rounded-md overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("Name")}</TableHead>
              <TableHead>{t("Role")}</TableHead>
              <TableHead>{t("Username")}</TableHead>
              <TableHead>{t("Phone")}</TableHead>
              <TableHead>{t("Active")}</TableHead>
              <TableHead>{t("Actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
            ) : employees?.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-4 text-muted-foreground">{t("No data")}</TableCell></TableRow>
            ) : (
              (employees as Record<string, unknown>[] | undefined)?.map(employee => (
                <TableRow key={String(employee.id)}>
                  <TableCell className="font-medium">{String(employee.name)}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${getRoleBadgeColor(String(employee.role))}`}>
                      {getRoleLabel(String(employee.role))}
                    </span>
                  </TableCell>
                  <TableCell>
                    {employee.username ? (
                      <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Key className="h-3 w-3" />
                        {String(employee.username)}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground opacity-50">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{String(employee.phone || "—")}</TableCell>
                  <TableCell>
                    <Switch
                      checked={Boolean(employee.isActive)}
                      onCheckedChange={(val) => handleToggleActive(Number(employee.id), val)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(employee)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(Number(employee.id))}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? t("Edit Employee") : t("Add Employee")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{t("Name")}</Label>
              <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>{t("Role")}</Label>
              <Select value={formData.role} onValueChange={(v) => setFormData({...formData, role: v as EmployeeRole})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">{t("Admin")}</SelectItem>
                  <SelectItem value="kitchen">{t("Kitchen Staff")}</SelectItem>
                  <SelectItem value="waiter">{t("Waiter")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("Phone")}</Label>
              <Input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
            </div>

            {/* Login credentials section */}
            <div className="pt-2 border-t">
              <p className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                <Key className="h-4 w-4" />
                {t("Login Credentials")}
              </p>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>{t("Username")}</Label>
                  <Input
                    value={formData.username}
                    onChange={e => setFormData({...formData, username: e.target.value})}
                    placeholder={t("Enter username")}
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("Password")}</Label>
                  <Input
                    type="password"
                    value={formData.password}
                    onChange={e => setFormData({...formData, password: e.target.value})}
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
