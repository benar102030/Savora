import { AdminLayout } from "@/components/layout/admin-layout";
import {
  useListDiscounts,
  useCreateDiscount,
  useDeleteDiscount,
  getListDiscountsQueryKey,
  DiscountCodeType,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, BadgePercent, Percent, Banknote, Ticket, Hash, Activity, CircleOff } from "lucide-react";
import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { formatIQD } from "@/lib/format";
import { useLanguage } from "@/hooks/use-language";
import { Badge } from "@/components/ui/badge";

export default function DiscountsPage() {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { data: discounts, isLoading } = useListDiscounts();
  const discountList = discounts ?? [];
  const createDiscount = useCreateDiscount();
  const deleteDiscount = useDeleteDiscount();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    code: "",
    type: DiscountCodeType.percentage as DiscountCodeType,
    value: 0,
    maxUses: 0,
  });

  const handleOpenNew = () => {
    setFormData({ code: "", type: DiscountCodeType.percentage, value: 0, maxUses: 0 });
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    createDiscount.mutate({
      data: {
        ...formData,
        value: Number.isFinite(formData.value) ? formData.value : 0,
        maxUses: formData.maxUses > 0 ? formData.maxUses : undefined,
      },
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListDiscountsQueryKey() });
        setIsDialogOpen(false);
      },
    });
  };

  const handleDelete = (id: number) => {
    if (confirm(t("Delete") + "?")) {
      deleteDiscount.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListDiscountsQueryKey() });
        },
      });
    }
  };

  const getTypeLabel = (type: string) => {
    return type === DiscountCodeType.percentage ? t("Percentage") : t("Fixed Amount");
  };

  const getTypeIcon = (type: string) => {
    return type === DiscountCodeType.percentage ? Percent : Banknote;
  };

  const getTypeBadgeColor = (type: string) => {
    if (type === DiscountCodeType.percentage) {
      return "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-300";
    }

    return "bg-sky-500/10 text-sky-700 border-sky-500/20 dark:text-sky-300";
  };

  const formatDiscountValue = (type: string, value: number) => {
    return type === DiscountCodeType.percentage ? `${value}%` : formatIQD(value);
  };

  const formatUses = (usedCount: number, maxUses?: number) => {
    return maxUses ? `${usedCount} / ${maxUses}` : String(usedCount);
  };

  const getUsagePercent = (usedCount: number, maxUses?: number) => {
    if (!maxUses) return 0;
    return Math.min(100, Math.round((usedCount / maxUses) * 100));
  };

  const stats = useMemo(() => {
    const total = discountList.length;
    const active = discountList.filter(discount => discount.isActive).length;
    const percentage = discountList.filter(discount => discount.type === DiscountCodeType.percentage).length;
    const totalUsed = discountList.reduce((sum, discount) => sum + discount.usedCount, 0);

    return [
      { label: t("Discounts"), value: total, icon: Ticket, tone: "text-slate-700 dark:text-slate-200", bg: "bg-slate-500/10" },
      { label: t("Active"), value: active, icon: Activity, tone: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-500/10" },
      { label: t("Percentage"), value: percentage, icon: Percent, tone: "text-amber-700 dark:text-amber-300", bg: "bg-amber-500/10" },
      { label: t("Used"), value: totalUsed, icon: BadgePercent, tone: "text-sky-700 dark:text-sky-300", bg: "bg-sky-500/10" },
    ];
  }, [discountList, t]);

  return (
    <AdminLayout>
      <div className="space-y-6 animate-slide-up">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <BadgePercent className="h-3.5 w-3.5" />
              {t("Discounts")}
            </div>
            <h2 className="text-3xl font-bold tracking-tight">{t("Discounts")}</h2>
          </div>
          <Button className="h-11 self-start sm:self-auto" onClick={handleOpenNew} data-testid="btn-new-discount">
            <Plus className="me-2 h-4 w-4" /> {t("Add Discount")}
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
              <h3 className="font-semibold">{t("Discounts")}</h3>
            </div>

            <div className="hidden overflow-x-auto lg:block">
              <Table className="min-w-[840px] table-fixed">
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="w-[220px] px-5 py-4 font-semibold">{t("Code")}</TableHead>
                    <TableHead className="w-[170px] px-4 py-4 text-center font-semibold">{t("Type")}</TableHead>
                    <TableHead className="w-[160px] px-4 py-4 text-center font-semibold">{t("Value")}</TableHead>
                    <TableHead className="w-[200px] px-4 py-4 font-semibold">{t("Used")} / {t("Max Uses")}</TableHead>
                    <TableHead className="w-[120px] px-4 py-4 text-center font-semibold">{t("Actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 4 }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell colSpan={5} className="px-5 py-3">
                          <Skeleton className="h-12 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : discountList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">{t("No data")}</TableCell>
                    </TableRow>
                  ) : (
                    discountList.map(discount => {
                      const TypeIcon = getTypeIcon(discount.type);
                      const usagePercent = getUsagePercent(discount.usedCount, discount.maxUses);

                      return (
                        <TableRow key={discount.id} className="hover:bg-muted/35">
                          <TableCell className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Hash className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-mono text-base font-extrabold tracking-normal">{discount.code}</p>
                                <p className="text-xs text-muted-foreground">ID {discount.id}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="px-4 py-4 text-center">
                            <Badge variant="outline" className={`gap-1.5 rounded-md ${getTypeBadgeColor(discount.type)}`}>
                              <TypeIcon className="h-3.5 w-3.5" />
                              {getTypeLabel(discount.type)}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-4 py-4 text-center font-semibold">
                            {formatDiscountValue(discount.type, discount.value)}
                          </TableCell>
                          <TableCell className="px-4 py-4">
                            <div className="flex items-center justify-between gap-3 text-sm">
                              <span className="font-medium">{formatUses(discount.usedCount, discount.maxUses)}</span>
                              {!discount.maxUses && <span className="text-xs text-muted-foreground">{t("Never")}</span>}
                            </div>
                            {discount.maxUses ? (
                              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${usagePercent}%` }} />
                              </div>
                            ) : null}
                          </TableCell>
                          <TableCell className="px-4 py-4">
                            <div className="flex justify-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:text-destructive"
                                onClick={() => handleDelete(discount.id)}
                                aria-label={t("Delete")}
                              >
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
              ) : discountList.length === 0 ? (
                <div className="py-10 text-center text-muted-foreground">{t("No data")}</div>
              ) : (
                discountList.map(discount => {
                  const TypeIcon = getTypeIcon(discount.type);
                  const usagePercent = getUsagePercent(discount.usedCount, discount.maxUses);

                  return (
                    <div key={discount.id} className="rounded-xl border bg-background p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Hash className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-mono text-base font-extrabold tracking-normal">{discount.code}</p>
                            <Badge variant="outline" className={`mt-1 gap-1.5 rounded-md ${getTypeBadgeColor(discount.type)}`}>
                              <TypeIcon className="h-3.5 w-3.5" />
                              {getTypeLabel(discount.type)}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-right font-bold">{formatDiscountValue(discount.type, discount.value)}</div>
                      </div>
                      <div className="mt-4">
                        <div className="mb-2 flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">{t("Used")}</span>
                          <span className="font-medium">{formatUses(discount.usedCount, discount.maxUses)}</span>
                        </div>
                        {discount.maxUses ? (
                          <div className="h-2 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${usagePercent}%` }} />
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CircleOff className="h-4 w-4" />
                            {t("Never")}
                          </div>
                        )}
                      </div>
                      <div className="mt-4 flex justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(discount.id)}
                        >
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
                <BadgePercent className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">{t("Used")}</h3>
                <p className="text-sm text-muted-foreground">{stats[3]?.value ?? 0} {t("Discounts")}</p>
              </div>
            </div>
            <div className="space-y-3">
              {discountList.slice(0, 5).map(discount => {
                const TypeIcon = getTypeIcon(discount.type);
                return (
                  <div key={discount.id} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <TypeIcon className="h-4 w-4 shrink-0 text-primary" />
                      <div className="min-w-0">
                        <p className="truncate font-mono text-sm font-bold">{discount.code}</p>
                        <p className="text-xs text-muted-foreground">{formatDiscountValue(discount.type, discount.value)}</p>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-semibold">{discount.usedCount}</span>
                  </div>
                );
              })}
              {!isLoading && discountList.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">{t("No data")}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{t("Add Discount")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-4">
            <div className="space-y-2">
              <Label>{t("Code")}</Label>
              <Input
                value={formData.code}
                onChange={e => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="WELCOME20"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("Type")}</Label>
                <Select value={formData.type} onValueChange={(v: string) => setFormData({ ...formData, type: v as DiscountCodeType })}>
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
                <Input
                  type="number"
                  min={0}
                  value={formData.value}
                  onChange={e => setFormData({ ...formData, value: Number(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="rounded-xl border bg-muted/30 p-4">
              <div className="space-y-2">
                <Label>{t("Max Uses")} (0 = {t("Never")})</Label>
                <Input
                  type="number"
                  min={0}
                  value={formData.maxUses}
                  onChange={e => setFormData({ ...formData, maxUses: Number(e.target.value) || 0 })}
                />
              </div>
            </div>
            <Button className="w-full" onClick={handleSave} disabled={createDiscount.isPending}>
              {createDiscount.isPending ? t("Loading...") : t("Save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
