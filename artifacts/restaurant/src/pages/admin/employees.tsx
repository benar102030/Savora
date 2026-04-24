import { AdminLayout } from "@/components/layout/admin-layout";
import { useListEmployees, useCreateEmployee, useUpdateEmployee, useDeleteEmployee, getListEmployeesQueryKey, EmployeeRole, type Employee } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { Switch } from "@/components/ui/switch";
import { useLanguage } from "@/hooks/use-language";

export default function EmployeesPage() {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { data: employees, isLoading } = useListEmployees();
  const createEmployee = useCreateEmployee();
  const updateEmployee = useUpdateEmployee();
  const deleteEmployee = useDeleteEmployee();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [formData, setFormData] = useState<{
    name: string;
    role: EmployeeRole;
    phone: string;
    isActive: boolean;
  }>({
    name: "", role: EmployeeRole.waiter, phone: "", isActive: true
  });

  const handleOpenNew = () => {
    setFormData({ name: "", role: EmployeeRole.waiter, phone: "", isActive: true });
    setEditingId(null);
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (employee: Employee) => {
    setFormData({
      name: employee.name,
      role: employee.role,
      phone: employee.phone || "",
      isActive: employee.isActive
    });
    setEditingId(employee.id);
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (editingId) {
      updateEmployee.mutate({ id: editingId, data: formData }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() });
          setIsDialogOpen(false);
        }
      });
    } else {
      createEmployee.mutate({ data: formData }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() });
          setIsDialogOpen(false);
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm(t("Delete") + "?")) {
      deleteEmployee.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() });
        }
      });
    }
  };

  const getRoleLabel = (role: string) => {
    if (role === "admin") return t("Admin");
    if (role === "kitchen") return t("Kitchen Staff");
    return t("Waiter");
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
              <TableHead>{t("Phone")}</TableHead>
              <TableHead>{t("Active")}</TableHead>
              <TableHead>{t("Actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
            ) : employees?.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-4 text-muted-foreground">{t("No data")}</TableCell></TableRow>
            ) : (
              employees?.map(employee => (
                <TableRow key={employee.id}>
                  <TableCell>{employee.name}</TableCell>
                  <TableCell>{getRoleLabel(employee.role)}</TableCell>
                  <TableCell>{employee.phone}</TableCell>
                  <TableCell>
                    <Switch checked={employee.isActive} onCheckedChange={(val) => updateEmployee.mutate({id: employee.id, data: {isActive: val}}, {onSuccess: () => queryClient.invalidateQueries({ queryKey: getListEmployeesQueryKey() })})} />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(employee)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(employee.id)}><Trash2 className="h-4 w-4" /></Button>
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
              <Select value={formData.role} onValueChange={(v: string) => setFormData({...formData, role: v as EmployeeRole})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={EmployeeRole.admin}>{t("Admin")}</SelectItem>
                  <SelectItem value={EmployeeRole.kitchen}>{t("Kitchen Staff")}</SelectItem>
                  <SelectItem value={EmployeeRole.waiter}>{t("Waiter")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("Phone")}</Label>
              <Input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
            </div>
            <Button className="w-full" onClick={handleSave}>{t("Save")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
