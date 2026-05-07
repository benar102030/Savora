import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  ordersTable,
  orderItemsTable,
  menuItemsTable,
  restaurantTablesTable,
  discountCodesTable,
  autoOffersTable,
  ingredientsTable,
  menuItemIngredientsTable,
} from "@workspace/db";
import {
  CreateOrderBody, UpdateOrderStatusBody, UpdateOrderStatusParams,
  GetOrderParams, ListOrdersQueryParams
} from "@workspace/api-zod";
import { z } from "zod/v4";
import { eq, and, desc, gte, lte, inArray } from "drizzle-orm";
import { broadcastRealtime } from "../lib/realtime";

const router: IRouter = Router();

const RefundBody = z.object({
  refundStatus: z.enum(["pending", "refunded", "cash_refunded", "failed", "not_required"]),
  refundNote: z.string().trim().max(1000).optional(),
});

const UpdateOrderItemsBody = z.object({
  customerPhone: z.string().trim().max(50).optional(),
  customerName: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1000).optional(),
  orderType: z.enum(["dine_in", "takeaway"]).optional(),
  paymentMethod: z.enum(["cash", "fib", "zaincash", "asia_hawala", "online"]),
  discountCode: z.string().trim().max(50).optional(),
  items: z.array(z.object({
    menuItemId: z.number().int().positive(),
    quantity: z.number().int().positive(),
    notes: z.string().trim().max(500).optional(),
  })).min(1),
});

const EDITABLE_ORDER_STATUSES = ["pending_approval", "new"] as const;

async function getFullOrder(orderId: number) {
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, orderId));
  if (!order) return null;

  const [table] = await db.select().from(restaurantTablesTable).where(eq(restaurantTablesTable.id, order.tableId));

  const items = await db
    .select({
      id: orderItemsTable.id,
      orderId: orderItemsTable.orderId,
      menuItemId: orderItemsTable.menuItemId,
      quantity: orderItemsTable.quantity,
      unitPrice: orderItemsTable.unitPrice,
      notes: orderItemsTable.notes,
      menuItemNameKu: menuItemsTable.nameKu,
      menuItemNameAr: menuItemsTable.nameAr,
      menuItemNameEn: menuItemsTable.nameEn,
        menuItemPrice: menuItemsTable.price,
        menuItemImageUrl: menuItemsTable.imageUrl,
        menuItemPreparationTime: menuItemsTable.preparationTime,
        menuItemCategoryId: menuItemsTable.categoryId,
        menuItemIsAvailable: menuItemsTable.isAvailable,
        menuItemIsFeatured: menuItemsTable.isFeatured,
        menuItemTrackStock: menuItemsTable.trackStock,
        menuItemStockCount: menuItemsTable.stockCount,
        menuItemLowStockThreshold: menuItemsTable.lowStockThreshold,
        menuItemModifierOptions: menuItemsTable.modifierOptions,
        menuItemSortOrder: menuItemsTable.sortOrder,
    })
    .from(orderItemsTable)
    .leftJoin(menuItemsTable, eq(orderItemsTable.menuItemId, menuItemsTable.id))
    .where(eq(orderItemsTable.orderId, orderId));

  const formattedItems = items.map(item => ({
    id: item.id,
    orderId: item.orderId,
    menuItemId: item.menuItemId,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    notes: item.notes,
    menuItem: item.menuItemId ? {
      id: item.menuItemId,
      categoryId: item.menuItemCategoryId,
      nameKu: item.menuItemNameKu,
      nameAr: item.menuItemNameAr,
      nameEn: item.menuItemNameEn,
      price: item.menuItemPrice,
      imageUrl: item.menuItemImageUrl,
        preparationTime: item.menuItemPreparationTime,
        isAvailable: item.menuItemIsAvailable,
        isFeatured: item.menuItemIsFeatured,
        trackStock: item.menuItemTrackStock,
        stockCount: item.menuItemStockCount,
        lowStockThreshold: item.menuItemLowStockThreshold,
        modifierOptions: item.menuItemModifierOptions,
        sortOrder: item.menuItemSortOrder,
      descriptionKu: null,
      descriptionAr: null,
      descriptionEn: null,
      category: null,
    } : null,
  }));

  return { ...order, items: formattedItems, table };
}

async function getTrackingOrder(orderId: number) {
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, orderId));
  if (!order) return null;

  const items = await db
    .select({
      id: orderItemsTable.id,
      quantity: orderItemsTable.quantity,
      notes: orderItemsTable.notes,
      nameEn: menuItemsTable.nameEn,
      nameKu: menuItemsTable.nameKu,
      nameAr: menuItemsTable.nameAr,
      unitPrice: orderItemsTable.unitPrice,
    })
    .from(orderItemsTable)
    .leftJoin(menuItemsTable, eq(orderItemsTable.menuItemId, menuItemsTable.id))
    .where(eq(orderItemsTable.orderId, orderId));

  return { ...order, items };
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function deductIngredientsForItems(
  tx: Tx,
  items: Array<{ menuItemId: number; quantity: number }>,
) {
  const requiredByIngredient = new Map<number, number>();

  for (const item of items) {
    const recipeRows = await tx
      .select({
        ingredientId: menuItemIngredientsTable.ingredientId,
        quantityRequired: menuItemIngredientsTable.quantityRequired,
      })
      .from(menuItemIngredientsTable)
      .where(eq(menuItemIngredientsTable.menuItemId, item.menuItemId));

    for (const recipeRow of recipeRows) {
      const current = requiredByIngredient.get(recipeRow.ingredientId) ?? 0;
      requiredByIngredient.set(
        recipeRow.ingredientId,
        current + Number(recipeRow.quantityRequired) * item.quantity,
      );
    }
  }

  for (const [ingredientId, requiredQuantity] of requiredByIngredient) {
    const [ingredient] = await tx
      .select()
      .from(ingredientsTable)
      .where(eq(ingredientsTable.id, ingredientId))
      .limit(1);

    if (!ingredient || !ingredient.isActive) {
      throw new Error(`INGREDIENT_NOT_FOUND:${ingredientId}`);
    }

    const currentStock = Number(ingredient.stockQuantity);
    if (currentStock < requiredQuantity) {
      throw new Error(`INSUFFICIENT_INGREDIENT:${ingredient.nameEn}`);
    }

    await tx
      .update(ingredientsTable)
      .set({ stockQuantity: String(currentStock - requiredQuantity) })
      .where(eq(ingredientsTable.id, ingredientId));
  }
}

async function restoreIngredientsForOrder(orderId: number) {
  const items = await db
    .select({
      menuItemId: orderItemsTable.menuItemId,
      quantity: orderItemsTable.quantity,
    })
    .from(orderItemsTable)
    .where(eq(orderItemsTable.orderId, orderId));

  const requiredByIngredient = new Map<number, number>();
  for (const item of items) {
    const recipeRows = await db
      .select({
        ingredientId: menuItemIngredientsTable.ingredientId,
        quantityRequired: menuItemIngredientsTable.quantityRequired,
      })
      .from(menuItemIngredientsTable)
      .where(eq(menuItemIngredientsTable.menuItemId, item.menuItemId));

    for (const recipeRow of recipeRows) {
      const current = requiredByIngredient.get(recipeRow.ingredientId) ?? 0;
      requiredByIngredient.set(
        recipeRow.ingredientId,
        current + Number(recipeRow.quantityRequired) * item.quantity,
      );
    }
  }

  for (const [ingredientId, quantity] of requiredByIngredient) {
    const [ingredient] = await db
      .select()
      .from(ingredientsTable)
      .where(eq(ingredientsTable.id, ingredientId))
      .limit(1);
    if (!ingredient) continue;
    await db
      .update(ingredientsTable)
      .set({ stockQuantity: String(Number(ingredient.stockQuantity) + quantity) })
      .where(eq(ingredientsTable.id, ingredientId));
  }
}

async function restoreIngredientsForItems(
  tx: Tx,
  items: Array<{ menuItemId: number; quantity: number }>,
) {
  const requiredByIngredient = new Map<number, number>();

  for (const item of items) {
    const recipeRows = await tx
      .select({
        ingredientId: menuItemIngredientsTable.ingredientId,
        quantityRequired: menuItemIngredientsTable.quantityRequired,
      })
      .from(menuItemIngredientsTable)
      .where(eq(menuItemIngredientsTable.menuItemId, item.menuItemId));

    for (const recipeRow of recipeRows) {
      const current = requiredByIngredient.get(recipeRow.ingredientId) ?? 0;
      requiredByIngredient.set(
        recipeRow.ingredientId,
        current + Number(recipeRow.quantityRequired) * item.quantity,
      );
    }
  }

  for (const [ingredientId, quantity] of requiredByIngredient) {
    const [ingredient] = await tx
      .select()
      .from(ingredientsTable)
      .where(eq(ingredientsTable.id, ingredientId))
      .limit(1);
    if (!ingredient) continue;
    await tx
      .update(ingredientsTable)
      .set({ stockQuantity: String(Number(ingredient.stockQuantity) + quantity) })
      .where(eq(ingredientsTable.id, ingredientId));
  }
}

async function deductStockAndIngredientsForOrder(tx: Tx, orderId: number) {
  const orderItems = await tx
    .select({
      menuItemId: orderItemsTable.menuItemId,
      quantity: orderItemsTable.quantity,
    })
    .from(orderItemsTable)
    .where(eq(orderItemsTable.orderId, orderId));

  for (const item of orderItems) {
    const [menuItem] = await tx.select().from(menuItemsTable).where(eq(menuItemsTable.id, item.menuItemId));
    if (!menuItem) throw new Error(`MENU_ITEM_NOT_FOUND:${item.menuItemId}`);
    if (!menuItem.isAvailable) throw new Error(`MENU_ITEM_UNAVAILABLE:${item.menuItemId}`);
    if (menuItem.trackStock && menuItem.stockCount < item.quantity) {
      throw new Error(`INSUFFICIENT_STOCK:${item.menuItemId}`);
    }
  }

  await deductIngredientsForItems(tx, orderItems);

  for (const item of orderItems) {
    const [menuItem] = await tx.select().from(menuItemsTable).where(eq(menuItemsTable.id, item.menuItemId));
    if (!menuItem || !menuItem.trackStock) continue;
    const nextStock = menuItem.stockCount - item.quantity;
    await tx
      .update(menuItemsTable)
      .set({
        stockCount: nextStock,
        isAvailable: nextStock > 0 ? menuItem.isAvailable : false,
      })
      .where(eq(menuItemsTable.id, menuItem.id));
  }
}

router.get("/orders", async (req, res) => {
  try {
    const query = ListOrdersQueryParams.parse(req.query);
    const conditions = [];
    if (query.status) conditions.push(eq(ordersTable.status, query.status));
    if (query.tableId !== undefined) conditions.push(eq(ordersTable.tableId, query.tableId));
    if (query.date) {
      const start = new Date(query.date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      conditions.push(gte(ordersTable.createdAt, start));
      conditions.push(lte(ordersTable.createdAt, end));
    }

    const orders = await db
      .select()
      .from(ordersTable)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(ordersTable.createdAt));

    const ordersWithItems = await Promise.all(
      orders.map(async (order) => getFullOrder(order.id))
    );

    res.json(ordersWithItems.filter(Boolean));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/orders", async (req, res) => {
  try {
    const body = CreateOrderBody.parse(req.body);
    const requiresApproval = false;
    const orderType = body.orderType ?? "dine_in";

    const result = await db.transaction(async (tx) => {
      const [table] = await tx.select().from(restaurantTablesTable).where(eq(restaurantTablesTable.id, body.tableId));
      if (!table) throw new Error("TABLE_NOT_FOUND");

      const itemsWithPrices = await Promise.all(
        body.items.map(async (item) => {
          const [menuItem] = await tx.select().from(menuItemsTable).where(eq(menuItemsTable.id, item.menuItemId));
          if (!menuItem) throw new Error(`MENU_ITEM_NOT_FOUND:${item.menuItemId}`);
          if (!menuItem.isAvailable) throw new Error(`MENU_ITEM_UNAVAILABLE:${item.menuItemId}`);
          if (menuItem.trackStock && menuItem.stockCount < item.quantity) {
            throw new Error(`INSUFFICIENT_STOCK:${item.menuItemId}`);
          }
          return { ...item, unitPrice: Number(menuItem.price), menuItem };
        })
      );

      const subtotal = itemsWithPrices.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

      let discountAmount = 0;
      let discountCodeUsed: string | undefined;

      if (body.discountCode) {
        const [discount] = await tx.select().from(discountCodesTable)
          .where(eq(discountCodesTable.code, body.discountCode.toUpperCase()));
        if (
          discount &&
          discount.isActive &&
          (!discount.maxUses || discount.usedCount < discount.maxUses) &&
          (!discount.expiresAt || discount.expiresAt > new Date())
        ) {
          if (discount.type === "percentage") {
            discountAmount = Math.round((subtotal * Number(discount.value)) / 100);
          } else {
            discountAmount = Number(discount.value);
          }
          discountCodeUsed = discount.code;
          await tx.update(discountCodesTable)
            .set({ usedCount: discount.usedCount + 1 })
            .where(eq(discountCodesTable.id, discount.id));
        }
      }

      if (!discountCodeUsed) {
        const [offer] = await tx
          .select()
          .from(autoOffersTable)
          .where(and(eq(autoOffersTable.isActive, true), lte(autoOffersTable.minSubtotal, String(subtotal))))
          .orderBy(desc(autoOffersTable.minSubtotal))
          .limit(1);

        if (offer) {
          discountAmount = offer.type === "percentage"
            ? Math.round((subtotal * Number(offer.value)) / 100)
            : Number(offer.value);
          discountCodeUsed = `AUTO:${offer.name}`;
        }
      }

      const total = Math.max(0, subtotal - discountAmount);
      const maxPrepTime = Math.max(...itemsWithPrices.map(i => i.menuItem.preparationTime ?? 15));
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const mergeStatuses = requiresApproval
        ? ["pending_approval"] as const
        : ["pending_approval", "new"] as const;

      const [activeOrder] = orderType === "dine_in"
        ? await tx
          .select()
          .from(ordersTable)
          .where(and(
            eq(ordersTable.tableId, body.tableId),
            eq(ordersTable.orderType, orderType),
            inArray(ordersTable.status, [...mergeStatuses]),
            gte(ordersTable.createdAt, todayStart),
          ))
          .orderBy(desc(ordersTable.createdAt))
          .limit(1)
        : [];

      if (activeOrder) {
        if (!requiresApproval) {
          await deductIngredientsForItems(tx, itemsWithPrices);
        }

        const nextSubtotal = Number(activeOrder.subtotal) + subtotal;
        const nextDiscountAmount = Number(activeOrder.discountAmount) + discountAmount;
        const nextTotal = Math.max(0, nextSubtotal - nextDiscountAmount);
        const nextEstimatedTime = Math.max(activeOrder.estimatedTime ?? 0, maxPrepTime);
        const nextDiscountCode = activeOrder.discountCode ?? discountCodeUsed;

        await tx.insert(orderItemsTable).values(
          itemsWithPrices.map(item => ({
            orderId: activeOrder.id,
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            unitPrice: String(item.unitPrice),
            notes: item.notes,
          }))
        );

        const [updatedOrder] = await tx
          .update(ordersTable)
          .set({
            customerPhone: body.customerPhone ?? activeOrder.customerPhone,
            customerName: body.customerName ?? activeOrder.customerName,
            notes: [activeOrder.notes, body.notes].filter(Boolean).join("\n") || undefined,
            orderType,
            status: activeOrder.status === "ready" || activeOrder.status === "delivered" ? "new" : activeOrder.status,
            paymentMethod: body.paymentMethod,
            paymentStatus: body.paymentMethod === "cash" ? activeOrder.paymentStatus : "paid",
            discountCode: nextDiscountCode,
            discountAmount: String(nextDiscountAmount),
            subtotal: String(nextSubtotal),
            total: String(nextTotal),
            estimatedTime: nextEstimatedTime,
            updatedAt: new Date(),
          })
          .where(eq(ordersTable.id, activeOrder.id))
          .returning();

        if (!requiresApproval) {
          for (const item of itemsWithPrices) {
            if (!item.menuItem.trackStock) continue;
            const nextStock = item.menuItem.stockCount - item.quantity;
            await tx
              .update(menuItemsTable)
              .set({
                stockCount: nextStock,
                isAvailable: nextStock > 0 ? item.menuItem.isAvailable : false,
              })
              .where(eq(menuItemsTable.id, item.menuItem.id));
          }
        }

        return updatedOrder;
      }

      const [order] = await tx.insert(ordersTable).values({
        tableId: body.tableId,
        tableNumber: table.tableNumber,
        customerPhone: body.customerPhone,
        customerName: body.customerName,
        notes: body.notes,
        orderType,
        status: requiresApproval ? "pending_approval" : "new",
        paymentMethod: body.paymentMethod,
        paymentStatus: body.paymentMethod === "cash" ? "unpaid" : "paid",
        discountCode: discountCodeUsed,
        discountAmount: String(discountAmount),
        subtotal: String(subtotal),
        total: String(total),
        estimatedTime: maxPrepTime,
      }).returning();

      if (!requiresApproval) {
        await deductIngredientsForItems(tx, itemsWithPrices);
      }

      await tx.insert(orderItemsTable).values(
        itemsWithPrices.map(item => ({
          orderId: order.id,
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          unitPrice: String(item.unitPrice),
          notes: item.notes,
        }))
      );

      if (!requiresApproval) {
        for (const item of itemsWithPrices) {
          if (!item.menuItem.trackStock) continue;
          const nextStock = item.menuItem.stockCount - item.quantity;
          await tx
            .update(menuItemsTable)
            .set({
              stockCount: nextStock,
              isAvailable: nextStock > 0 ? item.menuItem.isAvailable : false,
            })
            .where(eq(menuItemsTable.id, item.menuItem.id));
        }
      }

      return order;
    });

    const fullOrder = await getFullOrder(result.id);
    broadcastRealtime("order:created", {
      id: result.id,
      tableId: result.tableId,
      tableNumber: result.tableNumber,
      status: result.status,
    });
    res.status(201).json(fullOrder);
  } catch (err) {
    if (err instanceof Error && err.message === "TABLE_NOT_FOUND") {
      res.status(404).json({ error: "Table not found" });
      return;
    }
    if (err instanceof Error && err.message.startsWith("MENU_ITEM_NOT_FOUND")) {
      res.status(404).json({ error: "One or more menu items not found" });
      return;
    }
    if (err instanceof Error && err.message.startsWith("MENU_ITEM_UNAVAILABLE")) {
      res.status(409).json({ error: "One or more menu items are unavailable" });
      return;
    }
    if (err instanceof Error && err.message.startsWith("INSUFFICIENT_STOCK")) {
      res.status(409).json({ error: "One or more menu items are out of stock" });
      return;
    }
    if (err instanceof Error && err.message.startsWith("INGREDIENT_NOT_FOUND")) {
      res.status(409).json({ error: "One or more ingredients are unavailable" });
      return;
    }
    if (err instanceof Error && err.message.startsWith("INSUFFICIENT_INGREDIENT")) {
      const ingredientName = err.message.split(":", 2)[1] || "ingredient";
      res.status(409).json({ error: `Not enough ${ingredientName} in inventory` });
      return;
    }
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.patch("/orders/:id/items", async (req, res) => {
  try {
    const params = GetOrderParams.parse({ id: Number(req.params.id) });
    const body = UpdateOrderItemsBody.parse(req.body);

    const result = await db.transaction(async (tx) => {
      const [existingOrder] = await tx.select().from(ordersTable).where(eq(ordersTable.id, params.id));
      if (!existingOrder) throw new Error("ORDER_NOT_FOUND");
      if (!EDITABLE_ORDER_STATUSES.includes(existingOrder.status as typeof EDITABLE_ORDER_STATUSES[number])) {
        throw new Error("ORDER_LOCKED");
      }

      const oldItems = await tx
        .select({
          menuItemId: orderItemsTable.menuItemId,
          quantity: orderItemsTable.quantity,
        })
        .from(orderItemsTable)
        .where(eq(orderItemsTable.orderId, params.id));

      if (existingOrder.status !== "pending_approval") {
        for (const item of oldItems) {
          const [menuItem] = await tx.select().from(menuItemsTable).where(eq(menuItemsTable.id, item.menuItemId));
          if (!menuItem || !menuItem.trackStock) continue;
          await tx
            .update(menuItemsTable)
            .set({
              stockCount: menuItem.stockCount + item.quantity,
              isAvailable: true,
            })
            .where(eq(menuItemsTable.id, menuItem.id));
        }
        await restoreIngredientsForItems(tx, oldItems);
      }

      const itemsWithPrices = await Promise.all(
        body.items.map(async (item) => {
          const [menuItem] = await tx.select().from(menuItemsTable).where(eq(menuItemsTable.id, item.menuItemId));
          if (!menuItem) throw new Error(`MENU_ITEM_NOT_FOUND:${item.menuItemId}`);
          if (!menuItem.isAvailable) throw new Error(`MENU_ITEM_UNAVAILABLE:${item.menuItemId}`);
          if (menuItem.trackStock && menuItem.stockCount < item.quantity) {
            throw new Error(`INSUFFICIENT_STOCK:${item.menuItemId}`);
          }
          return { ...item, unitPrice: Number(menuItem.price), menuItem };
        })
      );

      const subtotal = itemsWithPrices.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      let discountAmount = 0;
      let discountCodeUsed: string | undefined;
      const requestedDiscountCode = body.discountCode?.trim().toUpperCase();

      if (requestedDiscountCode) {
        const [discount] = await tx.select().from(discountCodesTable)
          .where(eq(discountCodesTable.code, requestedDiscountCode));
        if (
          discount &&
          discount.isActive &&
          (!discount.maxUses || discount.usedCount < discount.maxUses || discount.code === existingOrder.discountCode) &&
          (!discount.expiresAt || discount.expiresAt > new Date())
        ) {
          discountAmount = discount.type === "percentage"
            ? Math.round((subtotal * Number(discount.value)) / 100)
            : Number(discount.value);
          discountCodeUsed = discount.code;

          if (discount.code !== existingOrder.discountCode) {
            await tx.update(discountCodesTable)
              .set({ usedCount: discount.usedCount + 1 })
              .where(eq(discountCodesTable.id, discount.id));
          }
        }
      }

      if (!discountCodeUsed) {
        const [offer] = await tx
          .select()
          .from(autoOffersTable)
          .where(and(eq(autoOffersTable.isActive, true), lte(autoOffersTable.minSubtotal, String(subtotal))))
          .orderBy(desc(autoOffersTable.minSubtotal))
          .limit(1);

        if (offer) {
          discountAmount = offer.type === "percentage"
            ? Math.round((subtotal * Number(offer.value)) / 100)
            : Number(offer.value);
          discountCodeUsed = `AUTO:${offer.name}`;
        }
      }

      if (existingOrder.status !== "pending_approval") {
        await deductIngredientsForItems(tx, itemsWithPrices);

        for (const item of itemsWithPrices) {
          if (!item.menuItem.trackStock) continue;
          const nextStock = item.menuItem.stockCount - item.quantity;
          await tx
            .update(menuItemsTable)
            .set({
              stockCount: nextStock,
              isAvailable: nextStock > 0 ? item.menuItem.isAvailable : false,
            })
            .where(eq(menuItemsTable.id, item.menuItem.id));
        }
      }

      await tx.delete(orderItemsTable).where(eq(orderItemsTable.orderId, params.id));
      await tx.insert(orderItemsTable).values(
        itemsWithPrices.map(item => ({
          orderId: params.id,
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          unitPrice: String(item.unitPrice),
          notes: item.notes,
        }))
      );

      const total = Math.max(0, subtotal - discountAmount);
      const maxPrepTime = Math.max(...itemsWithPrices.map(i => i.menuItem.preparationTime ?? 15));
      const orderType = body.orderType ?? existingOrder.orderType ?? "dine_in";
      const [updatedOrder] = await tx
        .update(ordersTable)
        .set({
          customerPhone: body.customerPhone || undefined,
          customerName: body.customerName || undefined,
          notes: body.notes || undefined,
          orderType,
          paymentMethod: body.paymentMethod,
          paymentStatus: body.paymentMethod === "cash" ? "unpaid" : "paid",
          discountCode: discountCodeUsed,
          discountAmount: String(discountAmount),
          subtotal: String(subtotal),
          total: String(total),
          estimatedTime: maxPrepTime,
          updatedAt: new Date(),
        })
        .where(eq(ordersTable.id, params.id))
        .returning();

      return updatedOrder;
    });

    const fullOrder = await getFullOrder(result.id);
    broadcastRealtime("order:updated", {
      id: result.id,
      tableId: result.tableId,
      tableNumber: result.tableNumber,
      status: result.status,
    });
    res.json(fullOrder);
  } catch (err) {
    if (err instanceof Error && err.message === "ORDER_NOT_FOUND") {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    if (err instanceof Error && err.message === "ORDER_LOCKED") {
      res.status(409).json({ error: "Order can no longer be edited" });
      return;
    }
    if (err instanceof Error && err.message.startsWith("MENU_ITEM_NOT_FOUND")) {
      res.status(404).json({ error: "One or more menu items not found" });
      return;
    }
    if (err instanceof Error && err.message.startsWith("MENU_ITEM_UNAVAILABLE")) {
      res.status(409).json({ error: "One or more menu items are unavailable" });
      return;
    }
    if (err instanceof Error && err.message.startsWith("INSUFFICIENT_STOCK")) {
      res.status(409).json({ error: "One or more menu items are out of stock" });
      return;
    }
    if (err instanceof Error && err.message.startsWith("INGREDIENT_NOT_FOUND")) {
      res.status(409).json({ error: "One or more ingredients are unavailable" });
      return;
    }
    if (err instanceof Error && err.message.startsWith("INSUFFICIENT_INGREDIENT")) {
      const ingredientName = err.message.split(":", 2)[1] || "ingredient";
      res.status(409).json({ error: `Not enough ${ingredientName} in inventory` });
      return;
    }
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.get("/orders/:id/status", async (req, res) => {
  try {
    const params = GetOrderParams.parse({ id: Number(req.params.id) });
    const order = await getTrackingOrder(params.id);
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    res.json(order);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/orders/:id", async (req, res) => {
  try {
    const params = GetOrderParams.parse({ id: Number(req.params.id) });
    const order = await getFullOrder(params.id);
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    res.json(order);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/orders/:id", async (req, res) => {
  try {
    const params = UpdateOrderStatusParams.parse({ id: Number(req.params.id) });
    const body = UpdateOrderStatusBody.parse(req.body);
    const [existingOrder] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.id));
    if (!existingOrder) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    if (body.status === "cancelled" && existingOrder.status !== "cancelled" && existingOrder.status !== "pending_approval") {
      const orderItems = await db
        .select({
          menuItemId: orderItemsTable.menuItemId,
          quantity: orderItemsTable.quantity,
        })
        .from(orderItemsTable)
        .where(eq(orderItemsTable.orderId, params.id));

      for (const item of orderItems) {
        const [menuItem] = await db.select().from(menuItemsTable).where(eq(menuItemsTable.id, item.menuItemId));
        if (!menuItem || !menuItem.trackStock) continue;
        await db
          .update(menuItemsTable)
          .set({
            stockCount: menuItem.stockCount + item.quantity,
            isAvailable: true,
          })
          .where(eq(menuItemsTable.id, menuItem.id));
      }

      await restoreIngredientsForOrder(params.id);
    }

    const nextRefundStatus =
      body.status === "cancelled" && existingOrder.status !== "cancelled"
        ? existingOrder.paymentMethod === "cash" ? "not_required" : "pending"
        : existingOrder.refundStatus;
    const nextPaymentStatus =
      body.status === "cancelled"
        ? existingOrder.paymentMethod === "cash" ? existingOrder.paymentStatus : "refunded"
        : body.status === "delivered" && existingOrder.paymentMethod === "cash"
          ? "paid"
          : existingOrder.paymentStatus;

    const [order] = await db.transaction(async (tx) => {
      if (existingOrder.status === "pending_approval" && body.status !== "pending_approval" && body.status !== "cancelled") {
        await deductStockAndIngredientsForOrder(tx, params.id);
      }

      return tx.update(ordersTable)
        .set({
          status: body.status,
          estimatedTime: body.estimatedTime,
          refundStatus: nextRefundStatus,
          paymentStatus: nextPaymentStatus,
          updatedAt: new Date(),
        })
        .where(eq(ordersTable.id, params.id))
        .returning();
    });
    const fullOrder = await getFullOrder(order.id);
    broadcastRealtime("order:updated", {
      id: order.id,
      tableId: order.tableId,
      tableNumber: order.tableNumber,
      status: order.status,
    });
    res.json(fullOrder);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.patch("/orders/:id/refund", async (req, res) => {
  try {
    const params = UpdateOrderStatusParams.parse({ id: Number(req.params.id) });
    const body = RefundBody.parse(req.body);

    const [existingOrder] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.id));
    if (!existingOrder) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    if (existingOrder.status !== "cancelled") {
      res.status(400).json({ error: "Refund status can only be changed for cancelled orders" });
      return;
    }

    const [order] = await db
      .update(ordersTable)
      .set({
        refundStatus: body.refundStatus,
        refundNote: body.refundNote,
        updatedAt: new Date(),
      })
      .where(eq(ordersTable.id, params.id))
      .returning();

    const fullOrder = await getFullOrder(order.id);
    broadcastRealtime("order:updated", {
      id: order.id,
      tableId: order.tableId,
      tableNumber: order.tableNumber,
      status: order.status,
      refundStatus: order.refundStatus,
    });
    res.json(fullOrder);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

export default router;
