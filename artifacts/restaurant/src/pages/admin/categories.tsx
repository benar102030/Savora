import { AdminLayout } from "@/components/layout/admin-layout";
import {
  getListCategoriesQueryKey,
  type Category,
  useCreateCategory,
  useDeleteCategory,
  useListCategories,
  useUpdateCategory,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/category-icon";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { useLanguage } from "@/hooks/use-language";
import { Switch } from "@/components/ui/switch";
import {
  CheckCircle2,
  Edit2,
  Languages,
  LayoutGrid,
  Plus,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";

export default function CategoriesPage() {
  const queryClient = useQueryClient();
  const { t, getLocalName, isRtl } = useLanguage();
  const { data: categories, isLoading } = useListCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    nameKu: "",
    nameAr: "",
    nameEn: "",
    icon: "",
    sortOrder: 0,
    isActive: true,
  });

  const activeCount = (categories || []).filter((category) => category.isActive).length;
  const inactiveCount = (categories || []).length - activeCount;

  const handleOpenNew = () => {
    setFormData({ nameKu: "", nameAr: "", nameEn: "", icon: "", sortOrder: 0, isActive: true });
    setEditingId(null);
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (category: Category) => {
    setFormData({
      nameKu: category.nameKu,
      nameAr: category.nameAr,
      nameEn: category.nameEn,
      icon: category.icon || "",
      sortOrder: category.sortOrder,
      isActive: category.isActive,
    });
    setEditingId(category.id);
    setIsDialogOpen(true);
  };

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });

  const handleSave = () => {
    if (editingId) {
      updateCategory.mutate(
        { id: editingId, data: formData },
        {
          onSuccess: () => {
            invalidate();
            setIsDialogOpen(false);
          },
        }
      );
    } else {
      createCategory.mutate(
        { data: formData },
        {
          onSuccess: () => {
            invalidate();
            setIsDialogOpen(false);
          },
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm(t("Delete") + "?")) {
      deleteCategory.mutate(
        { id },
        {
          onSuccess: () => {
            invalidate();
          },
        }
      );
    }
  };

  return (
    <AdminLayout>
      <div dir={isRtl ? "rtl" : "ltr"} className="space-y-8 animate-slide-up">
        <section
          className="overflow-hidden rounded-[28px] border px-6 py-6 md:px-8"
          style={{
            background: "linear-gradient(135deg, rgba(15,23,42,.98) 0%, rgba(17,24,39,.95) 55%, rgba(67,20,7,.55) 100%)",
            borderColor: "rgba(255,255,255,.08)",
            boxShadow: "0 20px 60px rgba(0,0,0,.2)",
          }}
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <div
                className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{ background: "rgba(245,158,11,.12)", color: "#f5c96b", border: "1px solid rgba(245,158,11,.2)" }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t("Categories")}
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">{t("Categories")}</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6" style={{ color: "rgba(255,255,255,.58)" }}>
                  {t("Shape how menu sections appear to guests")}
                </p>
              </div>
            </div>

            <Button onClick={handleOpenNew} data-testid="btn-new-category" className="self-start lg:self-auto">
              <Plus className="me-2 h-4 w-4" /> {t("Add Category")}
            </Button>
          </div>
        </section>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-32 w-full rounded-[24px]" />)
          ) : (
            [
              {
                label: t("Categories"),
                value: (categories || []).length,
                sub: t("Category Collection"),
                icon: LayoutGrid,
                color: "#f59e0b",
                bg: "rgba(245,158,11,.1)",
              },
              {
                label: t("Active Categories"),
                value: activeCount,
                sub: t("All sections are ready"),
                icon: CheckCircle2,
                color: "#22c55e",
                bg: "rgba(34,197,94,.1)",
              },
              {
                label: t("Inactive Categories"),
                value: inactiveCount,
                sub: t("Needs Attention"),
                icon: Tag,
                color: "#818cf8",
                bg: "rgba(129,140,248,.1)",
              },
              {
                label: t("Display Languages"),
                value: 3,
                sub: t("Preview each section before it appears on the menu"),
                icon: Languages,
                color: "#f97316",
                bg: "rgba(249,115,22,.1)",
              },
            ].map((card) => (
              <section
                key={card.label}
                className="rounded-[24px] border p-5"
                style={{
                  background: "hsl(var(--card))",
                  borderColor: "hsl(var(--border))",
                  boxShadow: "0 16px 40px rgba(0,0,0,.08)",
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium" style={{ color: "hsl(var(--muted-foreground))" }}>
                      {card.label}
                    </div>
                    <div className="mt-2 text-3xl font-black" style={{ color: "hsl(var(--foreground))" }}>
                      {card.value}
                    </div>
                    <div className="mt-2 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                      {card.sub}
                    </div>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: card.bg, color: card.color }}>
                    <card.icon className="h-5 w-5" />
                  </div>
                </div>
              </section>
            ))
          )}
        </div>

        <section
          className="rounded-[28px] border p-6"
          style={{
            background: "hsl(var(--card))",
            borderColor: "hsl(var(--border))",
            boxShadow: "0 16px 40px rgba(0,0,0,.08)",
          }}
        >
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                {t("Category Studio")}
              </h2>
              <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                {t("Preview each section before it appears on the menu")}
              </p>
            </div>
            <div className="inline-flex rounded-full px-3 py-1 text-xs font-semibold" style={{ background: "rgba(129,140,248,.1)", color: "#818cf8" }}>
              {(categories || []).length}
            </div>
          </div>

          {isLoading ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-64 w-full rounded-[24px]" />)}
            </div>
          ) : (categories || []).length === 0 ? (
            <div className="rounded-2xl border px-4 py-10 text-center text-muted-foreground" style={{ borderColor: "hsl(var(--border))" }}>
              {t("No data")}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {(categories || []).map((category) => (
                <article
                  key={category.id}
                  className="overflow-hidden rounded-[24px] border p-5 transition-all duration-300 hover:-translate-y-1"
                  style={{
                    background: "linear-gradient(180deg, rgba(255,255,255,.03), rgba(255,255,255,.015))",
                    borderColor: category.isActive ? "rgba(245,158,11,.18)" : "hsl(var(--border))",
                    boxShadow: category.isActive ? "0 16px 38px rgba(245,158,11,.12)" : "0 12px 32px rgba(0,0,0,.06)",
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-14 w-14 items-center justify-center rounded-2xl text-3xl"
                        style={{ background: "rgba(245,158,11,.1)", border: "1px solid rgba(245,158,11,.14)" }}
                      >
                        <CategoryIcon icon={category.icon} className="h-7 w-7 text-amber-500" />
                      </div>
                      <div>
                        <div className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                          {getLocalName(category)}
                        </div>
                        <div className="mt-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {category.nameEn}
                        </div>
                      </div>
                    </div>

                    <div
                      className="inline-flex rounded-full px-3 py-1 text-xs font-semibold"
                      style={{
                        background: category.isActive ? "rgba(34,197,94,.12)" : "rgba(148,163,184,.12)",
                        color: category.isActive ? "#22c55e" : "#94a3b8",
                      }}
                    >
                      {category.isActive ? t("Active") : t("Inactive")}
                    </div>
                  </div>

                  <div className="mt-5 space-y-3">
                    <div className="rounded-2xl px-4 py-3" style={{ background: "rgba(255,255,255,.03)" }}>
                      <div className="text-[11px] uppercase tracking-[0.14em]" style={{ color: "hsl(var(--muted-foreground))" }}>
                        Kurdish
                      </div>
                      <div className="mt-1 font-medium" dir="rtl" style={{ color: "hsl(var(--foreground))" }}>
                        {category.nameKu}
                      </div>
                    </div>
                    <div className="rounded-2xl px-4 py-3" style={{ background: "rgba(255,255,255,.03)" }}>
                      <div className="text-[11px] uppercase tracking-[0.14em]" style={{ color: "hsl(var(--muted-foreground))" }}>
                        Arabic
                      </div>
                      <div className="mt-1 font-medium" dir="rtl" style={{ color: "hsl(var(--foreground))" }}>
                        {category.nameAr}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl px-4 py-3 text-center" style={{ background: "rgba(255,255,255,.03)" }}>
                      <div className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                        {t("Sort Order")}
                      </div>
                      <div className="mt-1 text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                        {category.sortOrder}
                      </div>
                    </div>
                    <div className="rounded-2xl px-4 py-3 text-center" style={{ background: "rgba(255,255,255,.03)" }}>
                      <div className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                        {t("Active")}
                      </div>
                      <div className="mt-2 flex justify-center">
                        <Switch
                          checked={category.isActive}
                          onCheckedChange={(val) =>
                            updateCategory.mutate(
                              { id: category.id, data: { isActive: val } },
                              { onSuccess: () => invalidate() }
                            )
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <Button variant="ghost" size="sm" className="flex-1 justify-center" onClick={() => handleOpenEdit(category)} data-testid={`btn-edit-${category.id}`}>
                      <Edit2 className="me-2 h-4 w-4" /> {t("Edit")}
                    </Button>
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(category.id)} data-testid={`btn-delete-${category.id}`}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? t("Edit Category") : t("Add Category")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>English Name</Label>
                <Input value={formData.nameEn} onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })} data-testid="input-name-en" />
              </div>
              <div className="space-y-2">
                <Label>ناوی کوردی</Label>
                <Input value={formData.nameKu} onChange={(e) => setFormData({ ...formData, nameKu: e.target.value })} dir="rtl" data-testid="input-name-ku" />
              </div>
              <div className="space-y-2">
                <Label>الاسم العربي</Label>
                <Input value={formData.nameAr} onChange={(e) => setFormData({ ...formData, nameAr: e.target.value })} dir="rtl" data-testid="input-name-ar" />
              </div>
              <div className="space-y-2">
                <Label>{t("Icon")}</Label>
                <Input value={formData.icon} onChange={(e) => setFormData({ ...formData, icon: e.target.value })} data-testid="input-icon" />
                <p className="text-xs text-muted-foreground">pizza, utensils, cake, coffee</p>
              </div>
              <div className="space-y-2">
                <Label>{t("Sort Order")}</Label>
                <Input type="number" value={formData.sortOrder} onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value || "0") })} data-testid="input-sort" />
              </div>
              <div className="flex items-center justify-between rounded-2xl border px-4 py-3" style={{ borderColor: "hsl(var(--border))" }}>
                <div>
                  <div className="text-sm font-medium">{t("Active")}</div>
                  <div className="text-xs text-muted-foreground">{t("All sections are ready")}</div>
                </div>
                <Switch checked={formData.isActive} onCheckedChange={(val) => setFormData({ ...formData, isActive: val })} />
              </div>
              <Button className="w-full" onClick={handleSave} data-testid="btn-save-category">{t("Save")}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
