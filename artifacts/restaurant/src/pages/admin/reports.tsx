import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetReportSummary, useGetTopItems, GetReportSummaryPeriod, getGetReportSummaryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { formatIQD } from "@/lib/format";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Download } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";

export default function ReportsPage() {
  const [period, setPeriod] = useState<GetReportSummaryPeriod>(GetReportSummaryPeriod.today);
  const [isExporting, setIsExporting] = useState(false);
  const { t } = useLanguage();

  const { data: summary, isLoading: isLoadingSummary } = useGetReportSummary({ period }, { query: { queryKey: [...getGetReportSummaryQueryKey(), period] } });
  const { data: topItems, isLoading: isLoadingItems } = useGetTopItems({ limit: 10 });

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch(`/api/reports/export?period=${period}`);
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report-${period}-${new Date().toISOString().split("T")[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export error", err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t("Reports")}</h2>
          <p className="text-muted-foreground">{t("Sales and performance metrics.")}</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={period} onValueChange={(v: string) => setPeriod(v as GetReportSummaryPeriod)}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={GetReportSummaryPeriod.today}>{t("Today")}</SelectItem>
              <SelectItem value={GetReportSummaryPeriod.weekly}>{t("This Week")}</SelectItem>
              <SelectItem value={GetReportSummaryPeriod.monthly}>{t("This Month")}</SelectItem>
              <SelectItem value={GetReportSummaryPeriod.all}>{t("All Time")}</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={handleExport} disabled={isExporting} data-testid="export-excel-btn">
            <Download className="h-4 w-4 me-2" />
            {isExporting ? t("Loading...") : t("Export Excel")}
          </Button>
        </div>
      </div>

      {isLoadingSummary ? (
        <div className="grid gap-4 md:grid-cols-3 mb-8">
          {[1,2,3].map(i => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      ) : summary && (
        <div className="grid gap-4 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{t("Total Revenue")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatIQD(summary.totalRevenue)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{t("Completed Orders")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.completedOrders}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {t("out of")} {summary.totalOrders} {t("total")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{t("Average Order Value")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatIQD(summary.averageOrderValue)}</div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>{t("Top Selling Items")}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingItems ? (
              <Skeleton className="h-[300px] w-full" />
            ) : topItems && topItems.length > 0 ? (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topItems} layout="vertical" margin={{ top: 0, right: 0, bottom: 0, left: 50 }}>
                    <XAxis type="number" hide />
                    <YAxis dataKey="nameEn" type="category" tickLine={false} axisLine={false} fontSize={12} width={100} />
                    <Tooltip cursor={{ fill: "transparent" }} formatter={(value: number) => [`${value}`, t("Total")]} />
                    <Bar dataKey="totalOrders" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                {t("No data available")}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
