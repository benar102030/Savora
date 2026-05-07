import { pgTable, text, serial, integer, boolean, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { restaurantTablesTable } from "./tables";

export const reservationsTable = pgTable("reservations", {
  id: serial("id").primaryKey(),
  tableId: integer("table_id").references(() => restaurantTablesTable.id),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  partySize: integer("party_size").notNull().default(2),
  reservationTime: timestamp("reservation_time").notNull(),
  status: text("status").notNull().default("booked").$type<"booked" | "seated" | "cancelled" | "no_show">(),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertReservationSchema = createInsertSchema(reservationsTable).omit({ id: true, createdAt: true });
export type InsertReservation = z.infer<typeof insertReservationSchema>;
export type Reservation = typeof reservationsTable.$inferSelect;

export const expensesTable = pgTable("expenses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull().default("general"),
  amount: numeric("amount", { precision: 12, scale: 0 }).notNull(),
  note: text("note"),
  spentAt: timestamp("spent_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertExpenseSchema = createInsertSchema(expensesTable).omit({ id: true, createdAt: true });
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type Expense = typeof expensesTable.$inferSelect;

export const autoOffersTable = pgTable("auto_offers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  minSubtotal: numeric("min_subtotal", { precision: 12, scale: 0 }).notNull().default("0"),
  type: text("type").notNull().$type<"percentage" | "fixed">(),
  value: numeric("value", { precision: 10, scale: 2 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAutoOfferSchema = createInsertSchema(autoOffersTable).omit({ id: true, createdAt: true });
export type InsertAutoOffer = z.infer<typeof insertAutoOfferSchema>;
export type AutoOffer = typeof autoOffersTable.$inferSelect;
