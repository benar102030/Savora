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
  orderType: text("order_type").notNull().default("dine_in").$type<"dine_in" | "takeaway">(),
  status: text("status").notNull().default("new").$type<"pending_approval" | "new" | "preparing" | "ready" | "delivered" | "cancelled">(),
  paymentMethod: text("payment_method").notNull().$type<"cash" | "fib" | "zaincash" | "asia_hawala" | "online">(),
  paymentStatus: text("payment_status").notNull().default("unpaid").$type<"unpaid" | "paid" | "failed" | "refunded">(),
  refundStatus: text("refund_status").notNull().default("not_required").$type<"not_required" | "pending" | "refunded" | "cash_refunded" | "failed">(),
  refundNote: text("refund_note"),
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

export const orderReviewsTable = pgTable("order_reviews", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => ordersTable.id),
  tableId: integer("table_id").notNull().references(() => restaurantTablesTable.id),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOrderReviewSchema = createInsertSchema(orderReviewsTable).omit({ id: true, createdAt: true });
export type InsertOrderReview = z.infer<typeof insertOrderReviewSchema>;
export type OrderReview = typeof orderReviewsTable.$inferSelect;
