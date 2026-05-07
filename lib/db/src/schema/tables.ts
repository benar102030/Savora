import { pgTable, text, serial, integer, boolean, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const restaurantTablesTable = pgTable("restaurant_tables", {
  id: serial("id").primaryKey(),
  tableNumber: integer("table_number").notNull().unique(),
  name: text("name").notNull(),
  capacity: integer("capacity").notNull().default(4),
  isActive: boolean("is_active").notNull().default(true),
  qrCode: text("qr_code"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTableSchema = createInsertSchema(restaurantTablesTable).omit({ id: true, createdAt: true });
export type InsertTable = z.infer<typeof insertTableSchema>;
export type RestaurantTable = typeof restaurantTablesTable.$inferSelect;

export const categoriesTable = pgTable("categories", {
  id: serial("id").primaryKey(),
  nameKu: text("name_ku").notNull(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  icon: text("icon"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});

export const insertCategorySchema = createInsertSchema(categoriesTable).omit({ id: true });
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Category = typeof categoriesTable.$inferSelect;

export const menuItemsTable = pgTable("menu_items", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").notNull().references(() => categoriesTable.id),
  nameKu: text("name_ku").notNull(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  descriptionKu: text("description_ku"),
  descriptionAr: text("description_ar"),
  descriptionEn: text("description_en"),
  price: numeric("price", { precision: 12, scale: 0 }).notNull(),
  imageUrl: text("image_url"),
  preparationTime: integer("preparation_time").default(15),
  isAvailable: boolean("is_available").notNull().default(true),
  isFeatured: boolean("is_featured").notNull().default(false),
  trackStock: boolean("track_stock").notNull().default(false),
  stockCount: integer("stock_count").notNull().default(0),
  lowStockThreshold: integer("low_stock_threshold").notNull().default(5),
  modifierOptions: text("modifier_options").notNull().default("[]"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const insertMenuItemSchema = createInsertSchema(menuItemsTable).omit({ id: true });
export type InsertMenuItem = z.infer<typeof insertMenuItemSchema>;
export type MenuItem = typeof menuItemsTable.$inferSelect;

export const ingredientsTable = pgTable("ingredients", {
  id: serial("id").primaryKey(),
  nameKu: text("name_ku").notNull(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  unit: text("unit").notNull().default("g"),
  stockQuantity: numeric("stock_quantity", { precision: 12, scale: 3 }).notNull().default("0"),
  lowStockThreshold: numeric("low_stock_threshold", { precision: 12, scale: 3 }).notNull().default("0"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertIngredientSchema = createInsertSchema(ingredientsTable).omit({ id: true, createdAt: true });
export type InsertIngredient = z.infer<typeof insertIngredientSchema>;
export type Ingredient = typeof ingredientsTable.$inferSelect;

export const menuItemIngredientsTable = pgTable("menu_item_ingredients", {
  id: serial("id").primaryKey(),
  menuItemId: integer("menu_item_id").notNull().references(() => menuItemsTable.id),
  ingredientId: integer("ingredient_id").notNull().references(() => ingredientsTable.id),
  quantityRequired: numeric("quantity_required", { precision: 12, scale: 3 }).notNull(),
});

export const insertMenuItemIngredientSchema = createInsertSchema(menuItemIngredientsTable).omit({ id: true });
export type InsertMenuItemIngredient = z.infer<typeof insertMenuItemIngredientSchema>;
export type MenuItemIngredient = typeof menuItemIngredientsTable.$inferSelect;

export const employeesTable = pgTable("employees", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull().$type<"admin" | "kitchen" | "waiter">(),
  phone: text("phone"),
  username: text("username").unique(),
  passwordHash: text("password_hash"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertEmployeeSchema = createInsertSchema(employeesTable).omit({ id: true, createdAt: true });
export type InsertEmployee = z.infer<typeof insertEmployeeSchema>;
export type Employee = typeof employeesTable.$inferSelect;

export const discountCodesTable = pgTable("discount_codes", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  type: text("type").notNull().$type<"percentage" | "fixed">(),
  value: numeric("value", { precision: 10, scale: 2 }).notNull(),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertDiscountSchema = createInsertSchema(discountCodesTable).omit({ id: true, usedCount: true, createdAt: true });
export type InsertDiscount = z.infer<typeof insertDiscountSchema>;
export type DiscountCode = typeof discountCodesTable.$inferSelect;

export const tableRequestsTable = pgTable("table_requests", {
  id: serial("id").primaryKey(),
  tableId: integer("table_id").notNull().references(() => restaurantTablesTable.id),
  tableNumber: integer("table_number").notNull(),
  type: text("type").notNull().$type<"call_waiter" | "request_bill">(),
  status: text("status").notNull().default("pending").$type<"pending" | "done">(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type TableRequest = typeof tableRequestsTable.$inferSelect;
