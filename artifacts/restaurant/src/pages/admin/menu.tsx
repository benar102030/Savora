import { AdminLayout } from "@/components/layout/admin-layout";
import { useListMenuItems, useCreateMenuItem, useUpdateMenuItem, useDeleteMenuItem, getListMenuItemsQueryKey, useListCategories, type MenuItem } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit2, Trash2, Star } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { formatIQD } from "@/lib/format";
import { Switch } from "@/components/ui/switch";
import { useLanguage } from "@/hooks/use-language";

export default function MenuItemsPage() {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { data: menuItems, isLoading } = useListMenuItems({});
  const { data: categories } = useListCategories();
  const createMenuItem = useCreateMenuItem();
  const updateMenuItem = useUpdateMenuItem();
  const deleteMenuItem = useDeleteMenuItem();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    categoryId: 0,
    nameKu: "", nameAr: "", nameEn: "",
    descriptionKu: "", descriptionAr: "", descriptionEn: "",
    price: 0, imageUrl: "", preparationTime: 15, sortOrder: 0,
    isAvailable: true, isFeatured: false,
  });

  const handleOpenNew = () => {
    setFormData({
      categoryId: categories?.[0]?.id || 0,
      nameKu: "", nameAr: "", nameEn: "",
      descriptionKu: "", descriptionAr: "", descriptionEn: "",
      price: 0, imageUrl: "", preparationTime: 15, sortOrder: 0,
      isAvailable: true, isFeatured: false,
    });
    setEditingId(null);
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (item: MenuItem) => {
    setFormData({
      categoryId: item.categoryId,
      nameKu: item.nameKu, nameAr: item.nameAr, nameEn: item.nameEn,
      descriptionKu: item.descriptionKu || "", descriptionAr: item.descriptionAr || "", descriptionEn: item.descriptionEn || "",
      price: Number(item.price), imageUrl: item.imageUrl || "", preparationTime: item.preparationTime || 15, sortOrder: item.sortOrder,
      isAvailable: item.isAvailable, isFeatured: (item as MenuItem & { isFeatured?: boolean }).isFeatured ?? false,
    });
    setEditingId(item.id);
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (editingId) {
      updateMenuItem.mutate({ id: editingId, data: formData }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() });
          setIsDialogOpen(false);
        }
      });
    } else {
      createMenuItem.mutate({ data: formData }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() });
          setIsDialogOpen(false);
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm(t("Delete") + "?")) {
      deleteMenuItem.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() });
        }
      });
    }
  };

  const handleToggleFeatured = (item: MenuItem) => {
    const currentFeatured = (item as MenuItem & { isFeatured?: boolean }).isFeatured ?? false;
    updateMenuItem.mutate(
      { id: item.id, data: { isFeatured: !currentFeatured } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() }) }
    );
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold tracking-tight">{t("Menu Items")}</h2>
        <Button onClick={handleOpenNew} data-testid="btn-new-item">
          <Plus className="me-2 h-4 w-4" /> {t("Add Menu Item")}
        </Button>
      </div>

      <div className="bg-card border rounded-md overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("Image URL")}</TableHead>
              <TableHead>{t("Name")}</TableHead>
              <TableHead>{t("Category")}</TableHead>
              <TableHead>{t("Price")}</TableHead>
              <TableHead>{t("Available")}</TableHead>
              <TableHead>⭐ {t("Featured")}</TableHead>
              <TableHead>{t("Actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
            ) : menuItems?.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-4 text-muted-foreground">{t("No data")}</TableCell></TableRow>
            ) : (
              menuItems?.map(item => {
                const isFeatured = (item as MenuItem & { isFeatured?: boolean }).isFeatured ?? false;
                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.nameEn} className="w-10 h-10 object-cover rounded" />
                      ) : (
                        <div className="w-10 h-10 bg-muted rounded flex items-center justify-center text-xs text-muted-foreground">—</div>
                      )}
                    </TableCell>
                    <TableCell>{item.nameEn}</TableCell>
                    <TableCell>{item.category?.nameEn}</TableCell>
                    <TableCell>{formatIQD(item.price)}</TableCell>
                    <TableCell>
                      <Switch checked={item.isAvailable} onCheckedChange={(val) => updateMenuItem.mutate({id: item.id, data: {isAvailable: val}}, {onSuccess: () => queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() })})} />
                    </TableCell>
                    <TableCell>
                      <button
                        onClick={() => handleToggleFeatured(item)}
                        className="p-1.5 rounded-lg transition-all hover:scale-110"
                        title={isFeatured ? t("Remove from featured") : t("Mark as featured")}
                        style={{ color: isFeatured ? "#f59e0b" : "rgba(255,255,255,.2)" }}>
                        <Star className="h-5 w-5" fill={isFeatured ? "#f59e0b" : "none"} />
                      </button>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(item)}><Edit2 className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(item.id)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? t("Edit Menu Item") : t("Add Menu Item")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>{t("Category")}</Label>
              <Select value={formData.categoryId.toString()} onValueChange={v => setFormData({...formData, categoryId: parseInt(v)})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories?.map(c => (
                    <SelectItem key={c.id} value={c.id.toString()}>{c.nameEn}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>English Name</Label><Input value={formData.nameEn} onChange={e => setFormData({...formData, nameEn: e.target.value})} /></div>
              <div className="space-y-2"><Label>ناوی کوردی</Label><Input value={formData.nameKu} onChange={e => setFormData({...formData, nameKu: e.target.value})} dir="rtl" /></div>
              <div className="space-y-2"><Label>الاسم العربي</Label><Input value={formData.nameAr} onChange={e => setFormData({...formData, nameAr: e.target.value})} dir="rtl" /></div>
              <div className="space-y-2"><Label>{t("Price")} (IQD)</Label><Input type="number" value={formData.price} onChange={e => setFormData({...formData, price: parseInt(e.target.value)})} /></div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>{t("Image URL")}</Label><Input value={formData.imageUrl} onChange={e => setFormData({...formData, imageUrl: e.target.value})} /></div>
              <div className="space-y-2"><Label>{t("Prep Time")} ({t("min")})</Label><Input type="number" value={formData.preparationTime} onChange={e => setFormData({...formData, preparationTime: parseInt(e.target.value)})} /></div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl border" style={{ borderColor: formData.isFeatured ? "rgba(245,158,11,.4)" : undefined, background: formData.isFeatured ? "rgba(245,158,11,.05)" : undefined }}>
              <Star className="h-5 w-5" style={{ color: formData.isFeatured ? "#f59e0b" : "hsl(var(--muted-foreground))" }} fill={formData.isFeatured ? "#f59e0b" : "none"} />
              <div className="flex-1">
                <div className="text-sm font-medium">{t("Chef's Pick")}</div>
                <div className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>{t("Show in featured section on customer menu")}</div>
              </div>
              <Switch checked={formData.isFeatured} onCheckedChange={val => setFormData({...formData, isFeatured: val})} />
            </div>

            <Button className="w-full mt-4" onClick={handleSave}>{t("Save")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
