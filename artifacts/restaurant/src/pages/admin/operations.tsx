import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { formatIQD } from "@/lib/format";
import { CalendarClock, DollarSign, Gift, Plus, Printer, Trash2, Users } from "lucide-react";

interface Reservation {
  id: number;
  tableNumber: number | null;
  customerName: string;
  customerPhone: string;
  partySize: number;
  reservationTime: string;
  status: "booked" | "seated" | "cancelled" | "no_show";
  notes: string | null;
}

interface CustomerSummary {
  customerPhone: string;
  customerName: string | null;
  orderCount: number;
  totalSpent: string;
  lastOrderAt: string;
}

interface Expense {
  id: number;
  title: string;
  category: string;
  amount: string;
  note: string | null;
  spentAt: string;
}

interface AutoOffer {
  id: number;
  name: string;
  minSubtotal: string;
  type: "percentage" | "fixed";
  value: string;
  isActive: boolean;
}

interface DailyClose {
  date: string;
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  revenue: number;
  discounts: number;
  refunds: number;
  expenses: number;
  estimatedProfit: number;
  byPaymentMethod: Record<string, number>;
}

const defaultReservation = {
  customerName: "",
  customerPhone: "",
  partySize: 2,
  reservationTime: "",
  notes: "",
};

const defaultExpense = {
  title: "",
  category: "general",
  amount: 0,
  note: "",
};

const defaultOffer: {
  name: string;
  minSubtotal: number;
  type: "percentage" | "fixed";
  value: number;
  isActive: boolean;
} = {
  name: "",
  minSubtotal: 20000,
  type: "percentage" as const,
  value: 10,
  isActive: true,
};

export default function OperationsPage() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [offers, setOffers] = useState<AutoOffer[]>([]);
  const [dailyClose, setDailyClose] = useState<DailyClose | null>(null);
  const [reservationForm, setReservationForm] = useState(defaultReservation);
  const [expenseForm, setExpenseForm] = useState(defaultExpense);
  const [offerForm, setOfferForm] = useState(defaultOffer);

  const loadOperations = async () => {
    const [reservationRes, customerRes, expenseRes, offerRes, dailyCloseRes] = await Promise.all([
      fetch("/api/operations/reservations"),
      fetch("/api/operations/customers"),
      fetch("/api/operations/expenses"),
      fetch("/api/operations/offers"),
      fetch("/api/operations/daily-close"),
    ]);

    if (reservationRes.ok) setReservations(await reservationRes.json());
    if (customerRes.ok) setCustomers(await customerRes.json());
    if (expenseRes.ok) setExpenses(await expenseRes.json());
    if (offerRes.ok) setOffers(await offerRes.json());
    if (dailyCloseRes.ok) setDailyClose(await dailyCloseRes.json());
  };

  useEffect(() => {
    void loadOperations();
  }, []);

  useEffect(() => {
    const refresh = () => {
      void loadOperations();
    };

    window.addEventListener("savora:refresh", refresh);
    return () => window.removeEventListener("savora:refresh", refresh);
  }, []);

  const saveReservation = async () => {
    if (!reservationForm.customerName || !reservationForm.customerPhone || !reservationForm.reservationTime) return;
    const res = await fetch("/api/operations/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...reservationForm,
        reservationTime: new Date(reservationForm.reservationTime).toISOString(),
      }),
    });
    if (!res.ok) {
      toast({ variant: "destructive", title: t("Request failed"), description: t("Please try again") });
      return;
    }
    setReservationForm(defaultReservation);
    await loadOperations();
  };

  const updateReservationStatus = async (id: number, status: Reservation["status"]) => {
    const res = await fetch(`/api/operations/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) await loadOperations();
  };

  const saveExpense = async () => {
    if (!expenseForm.title || expenseForm.amount <= 0) return;
    const res = await fetch("/api/operations/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(expenseForm),
    });
    if (!res.ok) {
      toast({ variant: "destructive", title: t("Request failed"), description: t("Please try again") });
      return;
    }
    setExpenseForm(defaultExpense);
    await loadOperations();
  };

  const deleteExpense = async (id: number) => {
    const res = await fetch(`/api/operations/expenses/${id}`, { method: "DELETE" });
    if (res.ok) await loadOperations();
  };

  const saveOffer = async () => {
    if (!offerForm.name || offerForm.value <= 0) return;
    const res = await fetch("/api/operations/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(offerForm),
    });
    if (!res.ok) {
      toast({ variant: "destructive", title: t("Request failed"), description: t("Please try again") });
      return;
    }
    setOfferForm(defaultOffer);
    await loadOperations();
  };

  const printDailyClose = () => {
    if (!dailyClose) return;
    const paymentRows = Object.entries(dailyClose.byPaymentMethod)
      .map(([method, amount]) => `<div class="row"><span>${method}</span><strong>${formatIQD(amount)}</strong></div>`)
      .join("");
    const win = window.open("", "_blank", "width=420,height=640");
    if (!win) return;
    win.document.write(`<!doctype html><html><head><title>Daily Close</title><style>
      body{font-family:Arial,sans-serif;padding:24px;color:#111}.row{display:flex;justify-content:space-between;border-bottom:1px solid #ddd;padding:8px 0}
      h1{font-size:22px}.muted{color:#666;font-size:12px}@media print{button{display:none}}
    </style></head><body>
      <h1>Daily Close</h1><p class="muted">${dailyClose.date}</p>
      <div class="row"><span>Revenue</span><strong>${formatIQD(dailyClose.revenue)}</strong></div>
      <div class="row"><span>Expenses</span><strong>${formatIQD(dailyClose.expenses)}</strong></div>
      <div class="row"><span>Refunds</span><strong>${formatIQD(dailyClose.refunds)}</strong></div>
      <div class="row"><span>Estimated Profit</span><strong>${formatIQD(dailyClose.estimatedProfit)}</strong></div>
      <h2>Payment</h2>${paymentRows}
      <button onclick="window.print()">Print</button>
    </body></html>`);
    win.document.close();
  };

  const cards = useMemo(() => [
    { label: t("Reservations"), value: reservations.length, icon: CalendarClock },
    { label: t("Customers"), value: customers.length, icon: Users },
    { label: t("Expenses"), value: formatIQD(expenses.reduce((sum, item) => sum + Number(item.amount), 0)), icon: DollarSign },
    { label: t("Auto Offers"), value: offers.filter((offer) => offer.isActive).length, icon: Gift },
  ], [customers.length, expenses, offers, reservations.length, t]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-foreground">{t("Operations")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("Daily close, reservations, customers, expenses and offers")}</p>
          </div>
          <Button variant="outline" onClick={printDailyClose}>
            <Printer className="me-2 h-4 w-4" />
            {t("Print Daily Close")}
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {cards.map((card) => (
            <div key={card.label} className="rounded-lg border bg-card p-5">
              <card.icon className="mb-3 h-5 w-5 text-amber-500" />
              <div className="text-sm text-muted-foreground">{card.label}</div>
              <div className="mt-1 text-2xl font-bold">{card.value}</div>
            </div>
          ))}
        </div>

        <Tabs defaultValue="daily" className="space-y-4">
          <TabsList>
            <TabsTrigger value="daily">{t("Daily Close")}</TabsTrigger>
            <TabsTrigger value="reservations">{t("Reservations")}</TabsTrigger>
            <TabsTrigger value="customers">{t("Customers")}</TabsTrigger>
            <TabsTrigger value="expenses">{t("Expenses")}</TabsTrigger>
            <TabsTrigger value="offers">{t("Auto Offers")}</TabsTrigger>
          </TabsList>

          <TabsContent value="daily" className="rounded-lg border bg-card p-5">
            {dailyClose && (
              <div className="grid gap-4 md:grid-cols-4">
                <Metric label={t("Total Revenue")} value={formatIQD(dailyClose.revenue)} />
                <Metric label={t("Expenses")} value={formatIQD(dailyClose.expenses)} />
                <Metric label={t("Refunded")} value={formatIQD(dailyClose.refunds)} />
                <Metric label={t("Estimated Profit")} value={formatIQD(dailyClose.estimatedProfit)} strong />
                <Metric label={t("Orders")} value={dailyClose.totalOrders} />
                <Metric label={t("Completed Orders")} value={dailyClose.completedOrders} />
                <Metric label={t("Cancelled")} value={dailyClose.cancelledOrders} />
                <Metric label={t("Discount")} value={formatIQD(dailyClose.discounts)} />
              </div>
            )}
          </TabsContent>

          <TabsContent value="reservations" className="space-y-4">
            <section className="rounded-lg border bg-card p-5">
              <div className="grid gap-3 md:grid-cols-5">
                <Field label={t("Name")} value={reservationForm.customerName} onChange={(value) => setReservationForm({ ...reservationForm, customerName: value })} />
                <Field label={t("Phone")} value={reservationForm.customerPhone} onChange={(value) => setReservationForm({ ...reservationForm, customerPhone: value })} />
                <Field label={t("Capacity")} type="number" value={reservationForm.partySize} onChange={(value) => setReservationForm({ ...reservationForm, partySize: Number(value) })} />
                <Field label={t("Created")} type="datetime-local" value={reservationForm.reservationTime} onChange={(value) => setReservationForm({ ...reservationForm, reservationTime: value })} />
                <Button className="self-end" onClick={saveReservation}><Plus className="me-2 h-4 w-4" />{t("Add")}</Button>
              </div>
              <Textarea className="mt-3" placeholder={t("Notes")} value={reservationForm.notes} onChange={(event) => setReservationForm({ ...reservationForm, notes: event.target.value })} />
            </section>
            <DataTable headers={[t("Name"), t("Phone"), t("Capacity"), t("Created"), t("Status")]}>
              {reservations.map((reservation) => (
                <TableRow key={reservation.id}>
                  <TableCell>{reservation.customerName}</TableCell>
                  <TableCell>{reservation.customerPhone}</TableCell>
                  <TableCell>{reservation.partySize}</TableCell>
                  <TableCell>{new Date(reservation.reservationTime).toLocaleString()}</TableCell>
                  <TableCell>
                    <Select value={reservation.status} onValueChange={(value) => updateReservationStatus(reservation.id, value as Reservation["status"])}>
                      <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="booked">{t("Booked")}</SelectItem>
                        <SelectItem value="seated">{t("Seated")}</SelectItem>
                        <SelectItem value="cancelled">{t("Cancelled")}</SelectItem>
                        <SelectItem value="no_show">{t("No Show")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
            </DataTable>
          </TabsContent>

          <TabsContent value="customers">
            <DataTable headers={[t("Name"), t("Phone"), t("Orders"), t("Total Revenue"), t("Last updated")]}>
              {customers.map((customer) => (
                <TableRow key={customer.customerPhone}>
                  <TableCell>{customer.customerName || "-"}</TableCell>
                  <TableCell>{customer.customerPhone}</TableCell>
                  <TableCell>{customer.orderCount}</TableCell>
                  <TableCell>{formatIQD(Number(customer.totalSpent))}</TableCell>
                  <TableCell>{new Date(customer.lastOrderAt).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </DataTable>
          </TabsContent>

          <TabsContent value="expenses" className="space-y-4">
            <section className="rounded-lg border bg-card p-5">
              <div className="grid gap-3 md:grid-cols-4">
                <Field label={t("Name")} value={expenseForm.title} onChange={(value) => setExpenseForm({ ...expenseForm, title: value })} />
                <Field label={t("Category")} value={expenseForm.category} onChange={(value) => setExpenseForm({ ...expenseForm, category: value })} />
                <Field label={t("Value")} type="number" value={expenseForm.amount} onChange={(value) => setExpenseForm({ ...expenseForm, amount: Number(value) })} />
                <Button className="self-end" onClick={saveExpense}><Plus className="me-2 h-4 w-4" />{t("Add")}</Button>
              </div>
              <Textarea className="mt-3" placeholder={t("Notes")} value={expenseForm.note} onChange={(event) => setExpenseForm({ ...expenseForm, note: event.target.value })} />
            </section>
            <DataTable headers={[t("Name"), t("Category"), t("Value"), t("Created"), t("Actions")]}>
              {expenses.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>{expense.title}</TableCell>
                  <TableCell>{expense.category}</TableCell>
                  <TableCell>{formatIQD(Number(expense.amount))}</TableCell>
                  <TableCell>{new Date(expense.spentAt).toLocaleString()}</TableCell>
                  <TableCell><Button variant="ghost" size="icon" onClick={() => deleteExpense(expense.id)}><Trash2 className="h-4 w-4" /></Button></TableCell>
                </TableRow>
              ))}
            </DataTable>
          </TabsContent>

          <TabsContent value="offers" className="space-y-4">
            <section className="rounded-lg border bg-card p-5">
              <div className="grid gap-3 md:grid-cols-5">
                <Field label={t("Name")} value={offerForm.name} onChange={(value) => setOfferForm({ ...offerForm, name: value })} />
                <Field label={t("Subtotal")} type="number" value={offerForm.minSubtotal} onChange={(value) => setOfferForm({ ...offerForm, minSubtotal: Number(value) })} />
                <Select value={offerForm.type} onValueChange={(value) => setOfferForm({ ...offerForm, type: value as AutoOffer["type"] })}>
                  <SelectTrigger className="self-end"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">{t("Percentage")}</SelectItem>
                    <SelectItem value="fixed">{t("Fixed Amount")}</SelectItem>
                  </SelectContent>
                </Select>
                <Field label={t("Value")} type="number" value={offerForm.value} onChange={(value) => setOfferForm({ ...offerForm, value: Number(value) })} />
                <Button className="self-end" onClick={saveOffer}><Plus className="me-2 h-4 w-4" />{t("Add")}</Button>
              </div>
            </section>
            <DataTable headers={[t("Name"), t("Subtotal"), t("Type"), t("Value"), t("Status")]}>
              {offers.map((offer) => (
                <TableRow key={offer.id}>
                  <TableCell>{offer.name}</TableCell>
                  <TableCell>{formatIQD(Number(offer.minSubtotal))}</TableCell>
                  <TableCell>{offer.type}</TableCell>
                  <TableCell>{offer.type === "percentage" ? `${Number(offer.value)}%` : formatIQD(Number(offer.value))}</TableCell>
                  <TableCell>{offer.isActive ? t("Active") : t("Inactive")}</TableCell>
                </TableRow>
              ))}
            </DataTable>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}

function Metric({ label, value, strong }: { label: string; value: string | number; strong?: boolean }) {
  return (
    <div className="rounded-lg border bg-background/40 p-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className={`mt-1 ${strong ? "text-2xl text-emerald-500" : "text-xl"} font-bold`}>{value}</div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text" }: { label: string; value: string | number; onChange: (value: string) => void; type?: string }) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function DataTable({ headers, children }: { headers: string[]; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>{headers.map((header) => <TableHead key={header}>{header}</TableHead>)}</TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </section>
  );
}
