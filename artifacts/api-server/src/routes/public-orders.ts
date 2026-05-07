import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { ordersTable, orderItemsTable, menuItemsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/orders/:id/status", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid order id" });
      return;
    }
    const [order] = await db
      .select({
        id: ordersTable.id,
        status: ordersTable.status,
        tableNumber: ordersTable.tableNumber,
        tableId: ordersTable.tableId,
        customerName: ordersTable.customerName,
        orderType: ordersTable.orderType,
        estimatedTime: ordersTable.estimatedTime,
        total: ordersTable.total,
        createdAt: ordersTable.createdAt,
        updatedAt: ordersTable.updatedAt,
      })
      .from(ordersTable)
      .where(eq(ordersTable.id, id));

    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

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
      .where(eq(orderItemsTable.orderId, id));

    res.json({ ...order, items });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
