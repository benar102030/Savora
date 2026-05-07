import { AdminLayout } from "@/components/layout/admin-layout";
import { useListMenuItems, useCreateMenuItem, useUpdateMenuItem, useDeleteMenuItem, getListMenuItemsQueryKey, useListCategories, type MenuItem } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit2, EyeOff, Star } from "lucide-react";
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
  const { t, getLocalName, isRtl, language } = useLanguage();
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
    trackStock: false, stockCount: 0, lowStockThreshold: 5,
    modifierOptionsText: "",
  });

  const handleOpenNew = () => {
    setFormData({
      categoryId: categories?.[0]?.id || 0,
      nameKu: "", nameAr: "", nameEn: "",
      descriptionKu: "", descriptionAr: "", descriptionEn: "",
      price: 0, imageUrl: "", preparationTime: 15, sortOrder: 0,
      isAvailable: true, isFeatured: false,
      trackStock: false, stockCount: 0, lowStockThreshold: 5,
      modifierOptionsText: "",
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
      trackStock: (item as MenuItem & { trackStock?: boolean }).trackStock ?? false,
      stockCount: (item as MenuItem & { stockCount?: number }).stockCount ?? 0,
      lowStockThreshold: (item as MenuItem & { lowStockThreshold?: number }).lowStockThreshold ?? 5,
      modifierOptionsText: (() => {
        try {
          const parsed = JSON.parse((item as MenuItem & { modifierOptions?: string }).modifierOptions || "[]");
          return Array.isArray(parsed) ? parsed.join("\n") : "";
        } catch {
          return "";
        }
      })(),
    });
    setEditingId(item.id);
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    const { modifierOptionsText, ...rest } = formData;
    const normalizedPayload = {
      ...rest,
      modifierOptions: JSON.stringify(
        modifierOptionsText
          .split(/\r?\n/)
          .map((entry) => entry.trim())
          .filter(Boolean)
      ),
    };
    if (editingId) {
      updateMenuItem.mutate({ id: editingId, data: normalizedPayload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() });
          setIsDialogOpen(false);
        }
      });
    } else {
      createMenuItem.mutate({ data: normalizedPayload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() });
          setIsDialogOpen(false);
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm(t("Hide") + "?")) {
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
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-3xl font-bold tracking-tight" style={{ color: "hsl(var(--foreground))" }}>{t("Menu Items")}</h2>
          <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            {t("Smart restaurant ordering system")}
          </p>
        </div>
        <Button onClick={handleOpenNew} data-testid="btn-new-item">
          <Plus className="me-2 h-4 w-4" /> {t("Add Menu Item")}
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <Table className="min-w-[1080px] table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[132px] px-4 py-4 text-center font-semibold">{t("Image URL")}</TableHead>
              <TableHead className="w-[230px] px-4 py-4 text-center font-semibold">{t("Name")}</TableHead>
              <TableHead className="w-[180px] px-4 py-4 text-center font-semibold">{t("Category")}</TableHead>
              <TableHead className="w-[150px] px-4 py-4 text-center font-semibold">{t("Price")}</TableHead>
              <TableHead className="w-[110px] px-4 py-4 text-center font-semibold">{t("Stock")}</TableHead>
              <TableHead className="w-[120px] px-4 py-4 text-center font-semibold">{t("Modifiers")}</TableHead>
              <TableHead className="w-[120px] px-4 py-4 text-center font-semibold">{t("Available")}</TableHead>
              <TableHead className="w-[120px] px-4 py-4 text-center font-semibold">⭐ {t("Featured")}</TableHead>
              <TableHead className="w-[140px] px-4 py-4 text-center font-semibold">{t("Actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={9}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
            ) : menuItems?.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center py-4 text-muted-foreground">{t("No data")}</TableCell></TableRow>
            ) : (
              menuItems?.map(item => {
                const isFeatured = (item as MenuItem & { isFeatured?: boolean }).isFeatured ?? false;
                const trackStock = (item as MenuItem & { trackStock?: boolean }).trackStock ?? false;
                const stockCount = (item as MenuItem & { stockCount?: number }).stockCount ?? 0;
                const lowStockThreshold = (item as MenuItem & { lowStockThreshold?: number }).lowStockThreshold ?? 5;
                const modifierCount = (() => {
                  try {
                    const parsed = JSON.parse((item as MenuItem & { modifierOptions?: string }).modifierOptions || "[]");
                    return Array.isArray(parsed) ? parsed.length : 0;
                  } catch {
                    return 0;
                  }
                })();
                return (
                  <TableRow key={item.id}>
                    <TableCell className="px-4 py-3">
                      {item.imageUrl ? (
                        <div className="flex justify-center">
                          <img src={item.imageUrl} alt={item.nameEn} className="h-14 w-14 rounded-xl object-cover shadow-sm" />
                        </div>
                      ) : (
                        <div className="flex justify-center">
                          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-muted text-xs text-muted-foreground">—</div>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-center">
                      <div className="space-y-1">
                        <div className="font-semibold leading-6" style={{ color: "hsl(var(--foreground))" }}>
                          {getLocalName(item)}
                        </div>
                        {language !== "en" && (
                          <div className="text-xs leading-5" style={{ color: "hsl(var(--muted-foreground))" }}>
                            {item.nameEn}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-center">
                      <div className="font-medium" style={{ color: "hsl(var(--foreground))" }}>
                        {item.category ? getLocalName(item.category) : "-"}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-center font-semibold">{formatIQD(item.price)}</TableCell>
                    <TableCell className="px-4 py-3 text-center">
                      {trackStock ? (
                        <span className="text-xs font-semibold" style={{ color: stockCount <= lowStockThreshold ? "#f59e0b" : "hsl(var(--foreground))" }}>
                          {stockCount}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">{t("Off")}</span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-center">
                      <span className="text-xs text-muted-foreground">{modifierCount}</span>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="flex justify-center">
                        <Switch checked={item.isAvailable} onCheckedChange={(val) => updateMenuItem.mutate({id: item.id, data: {isAvailable: val}}, {onSuccess: () => queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() })})} />
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="flex justify-center">
                        <button
                          onClick={() => handleToggleFeatured(item)}
                          className="rounded-lg p-1.5 transition-all hover:scale-110"
                          title={isFeatured ? t("Remove from featured") : t("Mark as featured")}
                          style={{ color: isFeatured ? "#f59e0b" : "rgba(255,255,255,.2)" }}>
                          <Star className="h-5 w-5" fill={isFeatured ? "#f59e0b" : "none"} />
                        </button>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <div className={`flex justify-center gap-2 ${isRtl ? "flex-row-reverse" : ""}`}>
                        <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(item)}><Edit2 className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" className="text-destructive" title={t("Hide")} onClick={() => handleDelete(item.id)}><EyeOff className="h-4 w-4" /></Button>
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

            <div className="rounded-xl border p-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium">Stock Tracking</div>
                  <div className="text-xs text-muted-foreground">Manage remaining portions for this item.</div>
                </div>
                <Switch checked={formData.trackStock} onCheckedChange={val => setFormData({ ...formData, trackStock: val })} />
              </div>

              {formData.trackStock && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Stock Count</Label>
                    <Input type="number" value={formData.stockCount} onChange={e => setFormData({ ...formData, stockCount: parseInt(e.target.value || "0") })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Low Stock Alert</Label>
                    <Input type="number" value={formData.lowStockThreshold} onChange={e => setFormData({ ...formData, lowStockThreshold: parseInt(e.target.value || "0") })} />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Modifier Options</Label>
              <textarea
                value={formData.modifierOptionsText}
                onChange={e => setFormData({ ...formData, modifierOptionsText: e.target.value })}
                placeholder={"Extra cheese\nNo onion\nSpicy"}
                className="w-full min-h-28 rounded-xl border bg-background px-3 py-2 text-sm outline-none"
                style={{ borderColor: "hsl(var(--border))" }}
              />
              <p className="text-xs text-muted-foreground">One option per line. Customers can pick these before adding the item.</p>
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
