import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { autoOffersTable, expensesTable, ordersTable, reservationsTable, restaurantTablesTable } from "@workspace/db";
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { z } from "zod/v4";

const router: IRouter = Router();

function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

const ReservationBody = z.object({
  tableId: z.coerce.number().int().positive().optional().nullable(),
  customerName: z.string().min(1),
  customerPhone: z.string().min(1),
  partySize: z.coerce.number().int().positive().default(2),
  reservationTime: z.coerce.date(),
  status: z.enum(["booked", "seated", "cancelled", "no_show"]).default("booked"),
  notes: z.string().optional().nullable(),
});

const ExpenseBody = z.object({
  title: z.string().min(1),
  category: z.string().min(1).default("general"),
  amount: z.coerce.number().min(0),
  note: z.string().optional().nullable(),
  spentAt: z.coerce.date().optional(),
});

const AutoOfferBody = z.object({
  name: z.string().min(1),
  minSubtotal: z.coerce.number().min(0),
  type: z.enum(["percentage", "fixed"]),
  value: z.coerce.number().min(0),
  isActive: z.boolean().default(true),
});

router.get("/operations/reservations", async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: reservationsTable.id,
        tableId: reservationsTable.tableId,
        tableNumber: restaurantTablesTable.tableNumber,
        customerName: reservationsTable.customerName,
        customerPhone: reservationsTable.customerPhone,
        partySize: reservationsTable.partySize,
        reservationTime: reservationsTable.reservationTime,
        status: reservationsTable.status,
        notes: reservationsTable.notes,
        createdAt: reservationsTable.createdAt,
      })
      .from(reservationsTable)
      .leftJoin(restaurantTablesTable, eq(reservationsTable.tableId, restaurantTablesTable.id))
      .orderBy(desc(reservationsTable.reservationTime));
    res.json(rows);
  } catch (err) {
    reqLog(_req, err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/operations/reservations", async (req, res) => {
  try {
    const body = ReservationBody.parse(req.body);
    const [created] = await db.insert(reservationsTable).values(body).returning();
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: "Bad request" });
  }
});

router.patch("/operations/reservations/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const body = ReservationBody.partial().parse(req.body);
    const [updated] = await db.update(reservationsTable).set(body).where(eq(reservationsTable.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: "Reservation not found" });
      return;
    }
    res.json(updated);
  } catch {
    res.status(400).json({ error: "Bad request" });
  }
});

router.delete("/operations/reservations/:id", async (req, res) => {
  try {
    await db.delete(reservationsTable).where(eq(reservationsTable.id, Number(req.params.id)));
    res.status(204).send();
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/operations/customers", async (_req, res) => {
  try {
    const rows = await db
      .select({
        customerPhone: ordersTable.customerPhone,
        customerName: sql<string>`max(${ordersTable.customerName})`,
        orderCount: sql<number>`cast(count(*) as int)`,
        totalSpent: sql<number>`cast(coalesce(sum(cast(${ordersTable.total} as numeric)), 0) as numeric)`,
        lastOrderAt: sql<Date>`max(${ordersTable.createdAt})`,
      })
      .from(ordersTable)
      .where(sql`${ordersTable.customerPhone} is not null and ${ordersTable.customerPhone} <> ''`)
      .groupBy(ordersTable.customerPhone)
      .orderBy(desc(sql`max(${ordersTable.createdAt})`));
    res.json(rows);
  } catch (err) {
    reqLog(_req, err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/operations/customers/:phone/orders", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.customerPhone, req.params.phone))
      .orderBy(desc(ordersTable.createdAt))
      .limit(25);
    res.json(rows);
  } catch (err) {
    reqLog(req, err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/operations/expenses", async (_req, res) => {
  try {
    const rows = await db.select().from(expensesTable).orderBy(desc(expensesTable.spentAt));
    res.json(rows);
  } catch (err) {
    reqLog(_req, err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/operations/expenses", async (req, res) => {
  try {
    const body = ExpenseBody.parse(req.body);
    const [created] = await db.insert(expensesTable).values({
      ...body,
      amount: String(body.amount),
      spentAt: body.spentAt ?? new Date(),
    }).returning();
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: "Bad request" });
  }
});

router.delete("/operations/expenses/:id", async (req, res) => {
  try {
    await db.delete(expensesTable).where(eq(expensesTable.id, Number(req.params.id)));
    res.status(204).send();
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/operations/offers", async (_req, res) => {
  try {
    const rows = await db.select().from(autoOffersTable).orderBy(desc(autoOffersTable.createdAt));
    res.json(rows);
  } catch (err) {
    reqLog(_req, err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/operations/offers", async (req, res) => {
  try {
    const body = AutoOfferBody.parse(req.body);
    const [created] = await db.insert(autoOffersTable).values({
      ...body,
      minSubtotal: String(body.minSubtotal),
      value: String(body.value),
    }).returning();
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: "Bad request" });
  }
});

router.patch("/operations/offers/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const body = AutoOfferBody.partial().parse(req.body);
    const updateData: Partial<typeof autoOffersTable.$inferInsert> = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.minSubtotal !== undefined) updateData.minSubtotal = String(body.minSubtotal);
    if (body.type !== undefined) updateData.type = body.type;
    if (body.value !== undefined) updateData.value = String(body.value);
    if (body.isActive !== undefined) updateData.isActive = body.isActive;
    const [updated] = await db.update(autoOffersTable).set(updateData).where(eq(autoOffersTable.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: "Offer not found" });
      return;
    }
    res.json(updated);
  } catch {
    res.status(400).json({ error: "Bad request" });
  }
});

router.get("/operations/daily-close", async (_req, res) => {
  try {
    const { start, end } = todayRange();
    const orders = await db.select().from(ordersTable).where(and(gte(ordersTable.createdAt, start), lte(ordersTable.createdAt, end)));
    const expenses = await db.select().from(expensesTable).where(and(gte(expensesTable.spentAt, start), lte(expensesTable.spentAt, end)));

    const payableOrders = orders.filter((order) => order.status !== "cancelled");
    const revenue = payableOrders.reduce((sum, order) => sum + Number(order.total), 0);
    const discounts = payableOrders.reduce((sum, order) => sum + Number(order.discountAmount ?? 0), 0);
    const expenseTotal = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
    const refunds = orders
      .filter((order) => order.refundStatus !== "not_required")
      .reduce((sum, order) => sum + Number(order.total), 0);

    const byPaymentMethod = payableOrders.reduce<Record<string, number>>((acc, order) => {
      acc[order.paymentMethod] = (acc[order.paymentMethod] ?? 0) + Number(order.total);
      return acc;
    }, {});

    res.json({
      date: start.toISOString().slice(0, 10),
      totalOrders: orders.length,
      completedOrders: orders.filter((order) => order.status === "delivered").length,
      cancelledOrders: orders.filter((order) => order.status === "cancelled").length,
      revenue,
      discounts,
      refunds,
      expenses: expenseTotal,
      estimatedProfit: revenue - expenseTotal - refunds,
      byPaymentMethod,
    });
  } catch (err) {
    reqLog(_req, err);
    res.status(500).json({ error: "Internal server error" });
  }
});

function reqLog(req: { log?: { error: (err: unknown) => void } }, err: unknown) {
  req.log?.error(err);
}

export default router;
