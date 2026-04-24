import { pgTable, text, serial, integer, boolean, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { restaurantTablesTable, menuItemsTable } from "./tables";

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  tableId: integer("table_id").notNull().references(() => restaurantTablesTable.id),
  tableNumber: integer("table_number").notNull(),
  customerPhone: text("customer_phone"),
  customerName: text("customer_name"),
  notes: text("notes"),
  status: text("status").notNull().default("new").$type<"new" | "preparing" | "ready" | "delivered" | "cancelled">(),
  paymentMethod: text("payment_method").notNull().$type<"cash" | "online">(),
  discountCode: text("discount_code"),
  discountAmount: numeric("discount_amount", { precision: 12, scale: 0 }).notNull().default("0"),
  subtotal: numeric("subtotal", { precision: 12, scale: 0 }).notNull(),
  total: numeric("total", { precision: 12, scale: 0 }).notNull(),
  estimatedTime: integer("estimated_time"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertOrderSchema = createInsertSchema(ordersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof ordersTable.$inferSelect;

export const orderItemsTable = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => ordersTable.id),
  menuItemId: integer("menu_item_id").notNull().references(() => menuItemsTable.id),
  quantity: integer("quantity").notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 0 }).notNull(),
  notes: text("notes"),
});

export const insertOrderItemSchema = createInsertSchema(orderItemsTable).omit({ id: true });
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type OrderItem = typeof orderItemsTable.$inferSelect;
