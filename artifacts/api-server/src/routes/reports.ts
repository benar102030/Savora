import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { ordersTable, orderItemsTable, menuItemsTable, restaurantTablesTable } from "@workspace/db";
import { GetReportSummaryQueryParams, GetTopItemsQueryParams } from "@workspace/api-zod";
import { eq, and, gte, lte, sql, desc } from "drizzle-orm";
import * as XLSX from "xlsx";

const router: IRouter = Router();

router.get("/reports/today", async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const orders = await db.select().from(ordersTable)
      .where(and(gte(ordersTable.createdAt, today), lte(ordersTable.createdAt, tomorrow)));

    const totalOrders = orders.length;
    const completedOrders = orders.filter(o => o.status === "delivered").length;
    const cancelledOrders = orders.filter(o => o.status === "cancelled").length;
    const totalRevenue = orders
      .filter(o => o.status !== "cancelled")
      .reduce((sum, o) => sum + Number(o.total), 0);
    const averageOrderValue = completedOrders > 0 ? totalRevenue / completedOrders : 0;

    const hourlyMap: Record<number, { orders: number; revenue: number }> = {};
    for (let h = 0; h < 24; h++) hourlyMap[h] = { orders: 0, revenue: 0 };
    orders.forEach(order => {
      const hour = new Date(order.createdAt).getHours();
      hourlyMap[hour].orders++;
      if (order.status !== "cancelled") hourlyMap[hour].revenue += Number(order.total);
    });

    const hourlyBreakdown = Object.entries(hourlyMap)
      .map(([hour, data]) => ({ hour: Number(hour), ...data }))
      .filter(h => h.orders > 0);

    res.json({
      date: today.toISOString().split("T")[0],
      totalOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue,
      averageOrderValue,
      hourlyBreakdown,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/summary", async (req, res) => {
  try {
    const query = GetReportSummaryQueryParams.parse(req.query);
    const now = new Date();
    let startDate: Date | undefined;

    if (query.period === "today") {
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
    } else if (query.period === "weekly") {
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 7);
    } else if (query.period === "monthly") {
      startDate = new Date(now);
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
    }

    const orders = await db.select().from(ordersTable)
      .where(startDate ? gte(ordersTable.createdAt, startDate) : undefined);

    const totalOrders = orders.length;
    const completedOrders = orders.filter(o => o.status === "delivered").length;
    const cancelledOrders = orders.filter(o => o.status === "cancelled").length;
    const totalRevenue = orders
      .filter(o => o.status !== "cancelled")
      .reduce((sum, o) => sum + Number(o.total), 0);
    const averageOrderValue = completedOrders > 0 ? totalRevenue / completedOrders : 0;

    res.json({
      period: query.period,
      totalOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue,
      averageOrderValue,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/top-items", async (req, res) => {
  try {
    const query = GetTopItemsQueryParams.parse(req.query);
    const limit = query.limit ?? 10;

    const results = await db
      .select({
        menuItemId: orderItemsTable.menuItemId,
        nameKu: menuItemsTable.nameKu,
        nameAr: menuItemsTable.nameAr,
        nameEn: menuItemsTable.nameEn,
        imageUrl: menuItemsTable.imageUrl,
        totalOrders: sql<number>`cast(count(*) as int)`,
        totalRevenue: sql<number>`cast(sum(${orderItemsTable.quantity} * cast(${orderItemsTable.unitPrice} as numeric)) as numeric)`,
      })
      .from(orderItemsTable)
      .leftJoin(menuItemsTable, eq(orderItemsTable.menuItemId, menuItemsTable.id))
      .leftJoin(ordersTable, eq(orderItemsTable.orderId, ordersTable.id))
      .where(eq(ordersTable.status, "delivered"))
      .groupBy(
        orderItemsTable.menuItemId,
        menuItemsTable.nameKu,
        menuItemsTable.nameAr,
        menuItemsTable.nameEn,
        menuItemsTable.imageUrl,
      )
      .orderBy(desc(sql`count(*)`))
      .limit(limit);

    res.json(results);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/dashboard", async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const allOrdersToday = await db.select().from(ordersTable)
      .where(and(gte(ordersTable.createdAt, today), lte(ordersTable.createdAt, tomorrow)));

    const preparingOrders = await db.select().from(ordersTable).where(eq(ordersTable.status, "preparing"));
    const readyOrders = await db.select().from(ordersTable).where(eq(ordersTable.status, "ready"));
    const newOrders = await db.select().from(ordersTable).where(eq(ordersTable.status, "new"));

    const [{ tableCount }] = await db.select({ tableCount: sql<number>`cast(count(*) as int)` }).from(restaurantTablesTable);
    const [{ itemCount }] = await db.select({ itemCount: sql<number>`cast(count(*) as int)` }).from(menuItemsTable);

    const recentOrders = await db.select().from(ordersTable)
      .orderBy(desc(ordersTable.createdAt))
      .limit(10);

    const recentOrdersWithItems = await Promise.all(
      recentOrders.map(async (order) => {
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
            menuItemImageUrl: menuItemsTable.imageUrl,
          })
          .from(orderItemsTable)
          .leftJoin(menuItemsTable, eq(orderItemsTable.menuItemId, menuItemsTable.id))
          .where(eq(orderItemsTable.orderId, order.id));

        const formattedItems = items.map(item => ({
          id: item.id,
          orderId: item.orderId,
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          notes: item.notes,
          menuItem: item.menuItemId ? {
            id: item.menuItemId,
            nameKu: item.menuItemNameKu,
            nameAr: item.menuItemNameAr,
            nameEn: item.menuItemNameEn,
            imageUrl: item.menuItemImageUrl,
          } : null,
        }));

        const [table] = await db.select().from(restaurantTablesTable).where(eq(restaurantTablesTable.id, order.tableId));
        return { ...order, items: formattedItems, table };
      })
    );

    const todayRevenue = allOrdersToday
      .filter(o => o.status !== "cancelled")
      .reduce((sum, o) => sum + Number(o.total), 0);

    res.json({
      todayOrders: allOrdersToday.length,
      todayRevenue,
      activeOrders: newOrders.length + preparingOrders.length + readyOrders.length,
      newOrders: newOrders.length,
      preparingOrders: preparingOrders.length,
      readyOrders: readyOrders.length,
      totalTables: tableCount,
      totalMenuItems: itemCount,
      recentOrders: recentOrdersWithItems,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/export", async (req, res) => {
  try {
    const { period } = req.query as { period?: string };
    const now = new Date();
    let startDate: Date | undefined;

    if (period === "today") {
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
    } else if (period === "weekly") {
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === "monthly") {
      startDate = new Date(now);
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
    }

    const orders = await db
      .select({
        orderId: ordersTable.id,
        createdAt: ordersTable.createdAt,
        tableNumber: restaurantTablesTable.tableNumber,
        status: ordersTable.status,
        customerName: ordersTable.customerName,
        customerPhone: ordersTable.customerPhone,
        subtotal: ordersTable.subtotal,
        discountAmount: ordersTable.discountAmount,
        total: ordersTable.total,
        paymentMethod: ordersTable.paymentMethod,
      })
      .from(ordersTable)
      .leftJoin(restaurantTablesTable, eq(ordersTable.tableId, restaurantTablesTable.id))
      .where(startDate ? gte(ordersTable.createdAt, startDate) : undefined)
      .orderBy(desc(ordersTable.createdAt));

    const orderItems = await db
      .select({
        orderId: orderItemsTable.orderId,
        nameEn: menuItemsTable.nameEn,
        nameKu: menuItemsTable.nameKu,
        quantity: orderItemsTable.quantity,
        unitPrice: orderItemsTable.unitPrice,
      })
      .from(orderItemsTable)
      .leftJoin(menuItemsTable, eq(orderItemsTable.menuItemId, menuItemsTable.id));

    const ordersWs = XLSX.utils.json_to_sheet(
      orders.map(o => ({
        "Order ID": o.orderId,
        "Date": o.createdAt ? new Date(o.createdAt).toLocaleString() : "",
        "Table": o.tableNumber ?? "",
        "Status": o.status,
        "Customer Name": o.customerName ?? "",
        "Customer Phone": o.customerPhone ?? "",
        "Subtotal (IQD)": Number(o.subtotal),
        "Discount (IQD)": Number(o.discountAmount ?? 0),
        "Total (IQD)": Number(o.total),
        "Payment Method": o.paymentMethod,
      }))
    );

    const itemsWs = XLSX.utils.json_to_sheet(
      orderItems.map(i => ({
        "Order ID": i.orderId,
        "Item (EN)": i.nameEn ?? "",
        "Item (KU)": i.nameKu ?? "",
        "Quantity": i.quantity,
        "Unit Price (IQD)": Number(i.unitPrice),
        "Line Total (IQD)": i.quantity * Number(i.unitPrice),
      }))
    );

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ordersWs, "Orders");
    XLSX.utils.book_append_sheet(wb, itemsWs, "Order Items");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    const filename = `report-${period || "all"}-${new Date().toISOString().split("T")[0]}.xlsx`;

    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
