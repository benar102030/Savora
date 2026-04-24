import { AdminLayout } from "@/components/layout/admin-layout";
import { useListTables, useCreateTable, useUpdateTable, useDeleteTable, getListTablesQueryKey, type RestaurantTable } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit2, Trash2, QrCode } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { Switch } from "@/components/ui/switch";
import { useLanguage } from "@/hooks/use-language";

export default function TablesPage() {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { data: tables, isLoading } = useListTables();
  const createTable = useCreateTable();
  const updateTable = useUpdateTable();
  const deleteTable = useDeleteTable();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    tableNumber: 1, name: "", capacity: 4, isActive: true
  });

  const [qrTableId, setQrTableId] = useState<number | null>(null);

  const handleOpenNew = () => {
    setFormData({ tableNumber: 1, name: "", capacity: 4, isActive: true });
    setEditingId(null);
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (table: RestaurantTable) => {
    setFormData({
      tableNumber: table.tableNumber,
      name: table.name,
      capacity: table.capacity,
      isActive: table.isActive
    });
    setEditingId(table.id);
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (editingId) {
      updateTable.mutate({ id: editingId, data: formData }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTablesQueryKey() });
          setIsDialogOpen(false);
        }
      });
    } else {
      createTable.mutate({ data: formData }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTablesQueryKey() });
          setIsDialogOpen(false);
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm(t("Delete") + "?")) {
      deleteTable.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTablesQueryKey() });
        }
      });
    }
  };

  const getQrUrl = (tableId: number) => {
    const url = `${window.location.origin}/menu/${tableId}`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(url)}`;
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold tracking-tight">{t("Tables")}</h2>
        <Button onClick={handleOpenNew} data-testid="btn-new-table">
          <Plus className="me-2 h-4 w-4" /> {t("Add Table")}
        </Button>
      </div>

      <div className="bg-card border rounded-md overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("Table Number")}</TableHead>
              <TableHead>{t("Name")}</TableHead>
              <TableHead>{t("Capacity")}</TableHead>
              <TableHead>{t("Active")}</TableHead>
              <TableHead>{t("Actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
            ) : tables?.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-4 text-muted-foreground">{t("No data")}</TableCell></TableRow>
            ) : (
              tables?.map(table => (
                <TableRow key={table.id}>
                  <TableCell>{table.tableNumber}</TableCell>
                  <TableCell>{table.name}</TableCell>
                  <TableCell>{table.capacity} {t("seats")}</TableCell>
                  <TableCell>
                    <Switch checked={table.isActive} onCheckedChange={(val) => updateTable.mutate({id: table.id, data: {isActive: val}}, {onSuccess: () => queryClient.invalidateQueries({ queryKey: getListTablesQueryKey() })})} />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setQrTableId(table.id)}><QrCode className="h-4 w-4 text-primary" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(table)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(table.id)}><Trash2 className="h-4 w-4" /></Button>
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
            <DialogTitle>{editingId ? t("Edit Table") : t("Add Table")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{t("Table Number")}</Label>
              <Input type="number" value={formData.tableNumber} onChange={e => setFormData({...formData, tableNumber: parseInt(e.target.value)})} />
            </div>
            <div className="space-y-2">
              <Label>{t("Name")} ({t("Optional")})</Label>
              <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>{t("Capacity")}</Label>
              <Input type="number" value={formData.capacity} onChange={e => setFormData({...formData, capacity: parseInt(e.target.value)})} />
            </div>
            <Button className="w-full" onClick={handleSave}>{t("Save")}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={qrTableId !== null} onOpenChange={() => setQrTableId(null)}>
        <DialogContent className="sm:max-w-md flex flex-col items-center justify-center p-8">
          <DialogHeader>
            <DialogTitle>{t("QR Code")}</DialogTitle>
          </DialogHeader>
          {qrTableId && (
            <div className="mt-4 flex flex-col items-center">
              <img src={getQrUrl(qrTableId)} alt={`QR for Table ${qrTableId}`} className="w-64 h-64 border rounded p-2 bg-white" />
              <p className="mt-4 text-sm text-muted-foreground">{t("Scan QR to order")}</p>
              <a href={getQrUrl(qrTableId)} download={`table-${qrTableId}-qr.png`} className="mt-4 text-primary font-medium hover:underline">
                Download QR
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
