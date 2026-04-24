import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { ordersTable, orderItemsTable, menuItemsTable, restaurantTablesTable, discountCodesTable } from "@workspace/db";
import {
  CreateOrderBody, UpdateOrderStatusBody, UpdateOrderStatusParams,
  GetOrderParams, ListOrdersQueryParams
} from "@workspace/api-zod";
import { eq, and, desc, gte, lte } from "drizzle-orm";

const router: IRouter = Router();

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
      sortOrder: item.menuItemSortOrder,
      descriptionKu: null,
      descriptionAr: null,
      descriptionEn: null,
      category: null,
    } : null,
  }));

  return { ...order, items: formattedItems, table };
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

    const result = await db.transaction(async (tx) => {
      const [table] = await tx.select().from(restaurantTablesTable).where(eq(restaurantTablesTable.id, body.tableId));
      if (!table) throw new Error("TABLE_NOT_FOUND");

      const itemsWithPrices = await Promise.all(
        body.items.map(async (item) => {
          const [menuItem] = await tx.select().from(menuItemsTable).where(eq(menuItemsTable.id, item.menuItemId));
          if (!menuItem) throw new Error(`MENU_ITEM_NOT_FOUND:${item.menuItemId}`);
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

      const total = Math.max(0, subtotal - discountAmount);
      const maxPrepTime = Math.max(...itemsWithPrices.map(i => i.menuItem.preparationTime ?? 15));

      const [order] = await tx.insert(ordersTable).values({
        tableId: body.tableId,
        tableNumber: table.tableNumber,
        customerPhone: body.customerPhone,
        customerName: body.customerName,
        notes: body.notes,
        status: "new",
        paymentMethod: body.paymentMethod,
        discountCode: discountCodeUsed,
        discountAmount: String(discountAmount),
        subtotal: String(subtotal),
        total: String(total),
        estimatedTime: maxPrepTime,
      }).returning();

      await tx.insert(orderItemsTable).values(
        itemsWithPrices.map(item => ({
          orderId: order.id,
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          unitPrice: String(item.unitPrice),
          notes: item.notes,
        }))
      );

      return order;
    });

    const fullOrder = await getFullOrder(result.id);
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
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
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
    const [order] = await db.update(ordersTable)
      .set({ status: body.status, estimatedTime: body.estimatedTime, updatedAt: new Date() })
      .where(eq(ordersTable.id, params.id))
      .returning();
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    const fullOrder = await getFullOrder(order.id);
    res.json(fullOrder);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

export default router;
