import { useEffect, useMemo, useState } from "react";
import { useListMenuItems, type MenuItem } from "@workspace/api-client-react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { Boxes, Edit2, Plus, Trash2, UtensilsCrossed } from "lucide-react";

interface Ingredient {
  id: number;
  nameKu: string;
  nameAr: string;
  nameEn: string;
  unit: string;
  stockQuantity: string;
  lowStockThreshold: string;
  isActive: boolean;
}

interface RecipeRow {
  id: number;
  menuItemId: number;
  ingredientId: number;
  quantityRequired: string;
  ingredient: Ingredient | null;
}

type IngredientForm = {
  nameKu: string;
  nameAr: string;
  nameEn: string;
  unit: string;
  stockQuantity: number;
  lowStockThreshold: number;
  isActive: boolean;
};

export default function InventoryPage() {
  const { t, getLocalName } = useLanguage();
  const { toast } = useToast();
  const { data: menuItems } = useListMenuItems({});
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [selectedMenuItemId, setSelectedMenuItemId] = useState<number | null>(null);
  const [recipe, setRecipe] = useState<Array<{ ingredientId: number; quantityRequired: number }>>([]);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [ingredientDialogOpen, setIngredientDialogOpen] = useState(false);
  const [form, setForm] = useState<IngredientForm>({
    nameKu: "",
    nameAr: "",
    nameEn: "",
    unit: "g",
    stockQuantity: 0,
    lowStockThreshold: 0,
    isActive: true,
  });

  const selectedMenuItem = useMemo(
    () => menuItems?.find((item) => item.id === selectedMenuItemId),
    [menuItems, selectedMenuItemId],
  );

  const loadIngredients = async () => {
    const res = await fetch("/api/ingredients");
    if (res.ok) setIngredients(await res.json());
  };

  const loadRecipe = async (menuItemId: number) => {
    const res = await fetch(`/api/menu-items/${menuItemId}/ingredients`);
    if (!res.ok) return;
    const rows = await res.json() as RecipeRow[];
    setRecipe(rows.map((row) => ({
      ingredientId: row.ingredientId,
      quantityRequired: Number(row.quantityRequired),
    })));
  };

  useEffect(() => {
    loadIngredients();
  }, []);

  useEffect(() => {
    if (!selectedMenuItemId && menuItems?.length) setSelectedMenuItemId(menuItems[0].id);
  }, [menuItems, selectedMenuItemId]);

  useEffect(() => {
    if (selectedMenuItemId) loadRecipe(selectedMenuItemId);
  }, [selectedMenuItemId]);

  useEffect(() => {
    const refresh = () => {
      void loadIngredients();
      if (selectedMenuItemId) void loadRecipe(selectedMenuItemId);
    };

    window.addEventListener("savora:refresh", refresh);
    return () => window.removeEventListener("savora:refresh", refresh);
  }, [selectedMenuItemId]);

  const openNewIngredient = () => {
    setEditingIngredient(null);
    setForm({
      nameKu: "",
      nameAr: "",
      nameEn: "",
      unit: "g",
      stockQuantity: 0,
      lowStockThreshold: 0,
      isActive: true,
    });
    setIngredientDialogOpen(true);
  };

  const openEditIngredient = (ingredient: Ingredient) => {
    setEditingIngredient(ingredient);
    setForm({
      nameKu: ingredient.nameKu,
      nameAr: ingredient.nameAr,
      nameEn: ingredient.nameEn,
      unit: ingredient.unit,
      stockQuantity: Number(ingredient.stockQuantity),
      lowStockThreshold: Number(ingredient.lowStockThreshold),
      isActive: ingredient.isActive,
    });
    setIngredientDialogOpen(true);
  };

  const saveIngredient = async () => {
    const res = await fetch(editingIngredient ? `/api/ingredients/${editingIngredient.id}` : "/api/ingredients", {
      method: editingIngredient ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      toast({ variant: "destructive", title: t("Request failed"), description: t("Please try again") });
      return;
    }
    setIngredientDialogOpen(false);
    await loadIngredients();
  };

  const deleteIngredient = async (id: number) => {
    if (!confirm(t("Delete") + "?")) return;
    const res = await fetch(`/api/ingredients/${id}`, { method: "DELETE" });
    if (res.ok) await loadIngredients();
  };

  const updateRecipeRow = (index: number, next: Partial<{ ingredientId: number; quantityRequired: number }>) => {
    setRecipe((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, ...next } : row));
  };

  const saveRecipe = async () => {
    if (!selectedMenuItemId) return;
    const res = await fetch(`/api/menu-items/${selectedMenuItemId}/ingredients`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ingredients: recipe.filter((row) => row.ingredientId && row.quantityRequired > 0),
      }),
    });
    if (!res.ok) {
      toast({ variant: "destructive", title: t("Request failed"), description: t("Please try again") });
      return;
    }
    toast({ title: t("Saved"), description: selectedMenuItem ? getLocalName(selectedMenuItem) : t("Recipe") });
    await loadRecipe(selectedMenuItemId);
  };

  const lowStockIngredients = ingredients.filter((ingredient) =>
    Number(ingredient.stockQuantity) <= Number(ingredient.lowStockThreshold),
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight" style={{ color: "hsl(var(--foreground))" }}>
              {t("Inventory")}
            </h2>
            <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
              {t("Ingredients and recipes")}
            </p>
          </div>
          <Button onClick={openNewIngredient}>
            <Plus className="me-2 h-4 w-4" />
            {t("Add Ingredient")}
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border bg-card p-5">
            <div className="flex items-center gap-3">
              <Boxes className="h-5 w-5 text-amber-500" />
              <div>
                <div className="text-sm text-muted-foreground">{t("Ingredients")}</div>
                <div className="text-2xl font-bold">{ingredients.length}</div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border bg-card p-5">
            <div className="flex items-center gap-3">
              <UtensilsCrossed className="h-5 w-5 text-emerald-500" />
              <div>
                <div className="text-sm text-muted-foreground">{t("Recipes")}</div>
                <div className="text-2xl font-bold">{menuItems?.length ?? 0}</div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border bg-card p-5">
            <div className="text-sm text-muted-foreground">{t("Low Stock")}</div>
            <div className="text-2xl font-bold text-amber-500">{lowStockIngredients.length}</div>
          </div>
        </div>

        <section className="rounded-2xl border bg-card p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <Label>{t("Menu Item")}</Label>
              <Select value={selectedMenuItemId?.toString() ?? ""} onValueChange={(value) => setSelectedMenuItemId(Number(value))}>
                <SelectTrigger className="w-[280px]">
                  <SelectValue placeholder={t("Select")} />
                </SelectTrigger>
                <SelectContent>
                  {menuItems?.map((item: MenuItem) => (
                    <SelectItem key={item.id} value={String(item.id)}>{getLocalName(item)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setRecipe((current) => [...current, { ingredientId: ingredients[0]?.id ?? 0, quantityRequired: 1 }])}>
                <Plus className="me-2 h-4 w-4" />
                {t("Add")}
              </Button>
              <Button onClick={saveRecipe}>{t("Save")}</Button>
            </div>
          </div>

          <div className="space-y-3">
            {recipe.length === 0 ? (
              <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                {t("No ingredients assigned")}
              </div>
            ) : recipe.map((row, index) => (
              <div key={`${row.ingredientId}-${index}`} className="grid gap-3 rounded-xl border p-3 sm:grid-cols-[1fr_160px_48px]">
                <Select value={String(row.ingredientId)} onValueChange={(value) => updateRecipeRow(index, { ingredientId: Number(value) })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ingredients.map((ingredient) => (
                      <SelectItem key={ingredient.id} value={String(ingredient.id)}>
                        {getLocalName(ingredient)} ({ingredient.unit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  min="0"
                  step="0.001"
                  value={row.quantityRequired}
                  onChange={(event) => updateRecipeRow(index, { quantityRequired: Number(event.target.value) })}
                />
                <Button variant="ghost" size="icon" onClick={() => setRecipe((current) => current.filter((_, rowIndex) => rowIndex !== index))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("Name")}</TableHead>
                <TableHead>{t("Unit")}</TableHead>
                <TableHead>{t("Stock")}</TableHead>
                <TableHead>{t("Low Stock")}</TableHead>
                <TableHead className="text-right">{t("Actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ingredients.map((ingredient) => {
                const isLow = Number(ingredient.stockQuantity) <= Number(ingredient.lowStockThreshold);
                return (
                  <TableRow key={ingredient.id}>
                    <TableCell className="font-medium">{getLocalName(ingredient)}</TableCell>
                    <TableCell>{ingredient.unit}</TableCell>
                    <TableCell className={isLow ? "font-bold text-amber-500" : ""}>
                      {Number(ingredient.stockQuantity).toLocaleString()} {ingredient.unit}
                    </TableCell>
                    <TableCell>{Number(ingredient.lowStockThreshold).toLocaleString()} {ingredient.unit}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEditIngredient(ingredient)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive" onClick={() => deleteIngredient(ingredient.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </section>
      </div>

      <Dialog open={ingredientDialogOpen} onOpenChange={setIngredientDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingIngredient ? t("Edit") : t("Add Ingredient")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>{t("Name")} KU</Label>
              <Input value={form.nameKu} onChange={(event) => setForm({ ...form, nameKu: event.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>{t("Name")} AR</Label>
              <Input value={form.nameAr} onChange={(event) => setForm({ ...form, nameAr: event.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>{t("Name")} EN</Label>
              <Input value={form.nameEn} onChange={(event) => setForm({ ...form, nameEn: event.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-2">
                <Label>{t("Unit")}</Label>
                <Input value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label>{t("Stock")}</Label>
                <Input type="number" value={form.stockQuantity} onChange={(event) => setForm({ ...form, stockQuantity: Number(event.target.value) })} />
              </div>
              <div className="grid gap-2">
                <Label>{t("Low Stock")}</Label>
                <Input type="number" value={form.lowStockThreshold} onChange={(event) => setForm({ ...form, lowStockThreshold: Number(event.target.value) })} />
              </div>
            </div>
            <Button onClick={saveIngredient}>{t("Save")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
