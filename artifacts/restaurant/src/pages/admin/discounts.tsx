import { AdminLayout } from "@/components/layout/admin-layout";
import { useListDiscounts, useCreateDiscount, useDeleteDiscount, getListDiscountsQueryKey, DiscountCodeType } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { formatIQD } from "@/lib/format";
import { useLanguage } from "@/hooks/use-language";

export default function DiscountsPage() {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { data: discounts, isLoading } = useListDiscounts();
  const createDiscount = useCreateDiscount();
  const deleteDiscount = useDeleteDiscount();

  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const [formData, setFormData] = useState({
    code: "", type: DiscountCodeType.percentage as DiscountCodeType, value: 0, maxUses: 0
  });

  const handleOpenNew = () => {
    setFormData({ code: "", type: DiscountCodeType.percentage, value: 0, maxUses: 0 });
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    createDiscount.mutate({ data: {
      ...formData,
      maxUses: formData.maxUses > 0 ? formData.maxUses : undefined
    }}, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListDiscountsQueryKey() });
        setIsDialogOpen(false);
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm(t("Delete") + "?")) {
      deleteDiscount.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListDiscountsQueryKey() });
        }
      });
    }
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold tracking-tight">{t("Discounts")}</h2>
        <Button onClick={handleOpenNew} data-testid="btn-new-discount">
          <Plus className="me-2 h-4 w-4" /> {t("Add Discount")}
        </Button>
      </div>

      <div className="bg-card border rounded-md overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("Code")}</TableHead>
              <TableHead>{t("Type")}</TableHead>
              <TableHead>{t("Value")}</TableHead>
              <TableHead>{t("Used")} / {t("Max Uses")}</TableHead>
              <TableHead>{t("Actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
            ) : discounts?.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-4 text-muted-foreground">{t("No data")}</TableCell></TableRow>
            ) : (
              discounts?.map(discount => (
                <TableRow key={discount.id}>
                  <TableCell className="font-mono font-bold">{discount.code}</TableCell>
                  <TableCell>{discount.type === "percentage" ? t("Percentage") : t("Fixed Amount")}</TableCell>
                  <TableCell>
                    {discount.type === "percentage" ? `${discount.value}%` : formatIQD(discount.value)}
                  </TableCell>
                  <TableCell>{discount.usedCount} / {discount.maxUses || "∞"}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(discount.id)}><Trash2 className="h-4 w-4" /></Button>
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
            <DialogTitle>{t("Add Discount")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{t("Code")}</Label>
              <Input value={formData.code} onChange={e => setFormData({...formData, code: e.target.value.toUpperCase()})} placeholder="e.g. WELCOME20" />
            </div>
            <div className="space-y-2">
              <Label>{t("Type")}</Label>
              <Select value={formData.type} onValueChange={(v: string) => setFormData({...formData, type: v as DiscountCodeType})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={DiscountCodeType.percentage}>{t("Percentage")} (%)</SelectItem>
                  <SelectItem value={DiscountCodeType.fixed}>{t("Fixed Amount")} (IQD)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("Value")}</Label>
              <Input type="number" value={formData.value} onChange={e => setFormData({...formData, value: parseInt(e.target.value)})} />
            </div>
            <div className="space-y-2">
              <Label>{t("Max Uses")} (0 = {t("Never")})</Label>
              <Input type="number" value={formData.maxUses} onChange={e => setFormData({...formData, maxUses: parseInt(e.target.value)})} />
            </div>
            <Button className="w-full" onClick={handleSave}>{t("Save")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
