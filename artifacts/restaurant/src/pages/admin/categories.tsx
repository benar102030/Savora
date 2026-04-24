import { AdminLayout } from "@/components/layout/admin-layout";
import { useListCategories, useCreateCategory, useUpdateCategory, useDeleteCategory, getListCategoriesQueryKey, type Category } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";

export default function CategoriesPage() {
  const queryClient = useQueryClient();
  const { data: categories, isLoading } = useListCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [formData, setFormData] = useState({
    nameKu: "", nameAr: "", nameEn: "", icon: "", sortOrder: 0, isActive: true
  });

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
      isActive: category.isActive
    });
    setEditingId(category.id);
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (editingId) {
      updateCategory.mutate({ id: editingId, data: formData }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
          setIsDialogOpen(false);
        }
      });
    } else {
      createCategory.mutate({ data: formData }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
          setIsDialogOpen(false);
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure?")) {
      deleteCategory.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
        }
      });
    }
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold tracking-tight">Categories</h2>
        <Button onClick={handleOpenNew} data-testid="btn-new-category">
          <Plus className="mr-2 h-4 w-4" /> Add Category
        </Button>
      </div>

      <div className="bg-card border rounded-md overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Icon</TableHead>
              <TableHead>English Name</TableHead>
              <TableHead>Kurdish Name</TableHead>
              <TableHead>Arabic Name</TableHead>
              <TableHead>Order</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
            ) : categories?.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-4 text-muted-foreground">No categories found</TableCell></TableRow>
            ) : (
              categories?.map(category => (
                <TableRow key={category.id}>
                  <TableCell className="text-2xl">{category.icon}</TableCell>
                  <TableCell>{category.nameEn}</TableCell>
                  <TableCell>{category.nameKu}</TableCell>
                  <TableCell>{category.nameAr}</TableCell>
                  <TableCell>{category.sortOrder}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(category)} data-testid={`btn-edit-${category.id}`}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(category.id)} data-testid={`btn-delete-${category.id}`}><Trash2 className="h-4 w-4" /></Button>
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
            <DialogTitle>{editingId ? "Edit Category" : "New Category"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>English Name</Label>
              <Input value={formData.nameEn} onChange={e => setFormData({...formData, nameEn: e.target.value})} data-testid="input-name-en" />
            </div>
            <div className="space-y-2">
              <Label>Kurdish Name</Label>
              <Input value={formData.nameKu} onChange={e => setFormData({...formData, nameKu: e.target.value})} data-testid="input-name-ku" />
            </div>
            <div className="space-y-2">
              <Label>Arabic Name</Label>
              <Input value={formData.nameAr} onChange={e => setFormData({...formData, nameAr: e.target.value})} data-testid="input-name-ar" />
            </div>
            <div className="space-y-2">
              <Label>Icon (Emoji)</Label>
              <Input value={formData.icon} onChange={e => setFormData({...formData, icon: e.target.value})} data-testid="input-icon" />
            </div>
            <div className="space-y-2">
              <Label>Sort Order</Label>
              <Input type="number" value={formData.sortOrder} onChange={e => setFormData({...formData, sortOrder: parseInt(e.target.value)})} data-testid="input-sort" />
            </div>
            <Button className="w-full" onClick={handleSave} data-testid="btn-save-category">Save</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
