import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { tableRequestsTable, restaurantTablesTable } from "@workspace/db";
import { eq, and, desc, gte } from "drizzle-orm";
import { broadcastRealtime } from "../lib/realtime";

const router: IRouter = Router();
const publicRouter: IRouter = Router();

const COOLDOWN_MS = 2 * 60 * 1000; // 2 minutes

publicRouter.post("/requests", async (req, res) => {
  try {
    const { tableId, type } = req.body as { tableId?: unknown; type?: unknown };
    if (!tableId || typeof tableId !== "number") {
      res.status(400).json({ error: "tableId is required" });
      return;
    }
    if (type !== "call_waiter" && type !== "request_bill") {
      res.status(400).json({ error: "type must be call_waiter or request_bill" });
      return;
    }

    const [table] = await db
      .select({ id: restaurantTablesTable.id, tableNumber: restaurantTablesTable.tableNumber })
      .from(restaurantTablesTable)
      .where(eq(restaurantTablesTable.id, tableId));

    if (!table) {
      res.status(404).json({ error: "Table not found" });
      return;
    }

    // Server-side cooldown: reject if same tableId+type was sent within 2 minutes
    const cooldownSince = new Date(Date.now() - COOLDOWN_MS);
    const [recent] = await db
      .select({ id: tableRequestsTable.id, createdAt: tableRequestsTable.createdAt })
      .from(tableRequestsTable)
      .where(
        and(
          eq(tableRequestsTable.tableId, table.id),
          eq(tableRequestsTable.type, type),
          eq(tableRequestsTable.status, "pending"),
          gte(tableRequestsTable.createdAt, cooldownSince)
        )
      )
      .orderBy(desc(tableRequestsTable.createdAt))
      .limit(1);

    if (recent) {
      const retryAfterMs = COOLDOWN_MS - (Date.now() - new Date(recent.createdAt).getTime());
      const retryAfterSec = Math.ceil(retryAfterMs / 1000);
      res.status(429).json({
        error: "Too many requests",
        retryAfterSeconds: retryAfterSec,
      });
      return;
    }

    const [created] = await db.insert(tableRequestsTable).values({
      tableId: table.id,
      tableNumber: table.tableNumber,
      type,
      status: "pending",
    }).returning();

    broadcastRealtime("request:created", {
      id: created.id,
      tableId: created.tableId,
      tableNumber: created.tableNumber,
      type: created.type,
      status: created.status,
    });

    res.status(201).json(created);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/requests", async (req, res) => {
  try {
    const { status } = req.query as { status?: string };
    const conditions = [];
    if (status === "pending") conditions.push(eq(tableRequestsTable.status, "pending"));
    if (status === "done") conditions.push(eq(tableRequestsTable.status, "done"));

    const rows = await db
      .select()
      .from(tableRequestsTable)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(tableRequestsTable.createdAt));

    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/requests/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const { status } = req.body as { status?: unknown };
    if (status !== "pending" && status !== "done") {
      res.status(400).json({ error: "status must be pending or done" });
      return;
    }
    const [updated] = await db
      .update(tableRequestsTable)
      .set({ status })
      .where(eq(tableRequestsTable.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Request not found" });
      return;
    }
    broadcastRealtime("request:updated", {
      id: updated.id,
      tableId: updated.tableId,
      tableNumber: updated.tableNumber,
      type: updated.type,
      status: updated.status,
    });
    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export { publicRouter as publicRequestsRouter };
export default router;
