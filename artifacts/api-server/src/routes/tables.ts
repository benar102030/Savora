import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { restaurantTablesTable } from "@workspace/db";
import { CreateTableBody, UpdateTableBody, UpdateTableParams, DeleteTableParams, GetTableParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { clearCache, getCached, setCached } from "../lib/cache";

const router: IRouter = Router();
const PUBLIC_CACHE_TTL_MS = 5 * 60 * 1000;

router.get("/tables", async (req, res) => {
  try {
    const cached = getCached<unknown[]>("tables:all");
    if (cached) {
      res.setHeader("Cache-Control", "public, max-age=60");
      res.json(cached);
      return;
    }

    const tables = await db.select().from(restaurantTablesTable).orderBy(restaurantTablesTable.tableNumber);
    setCached("tables:all", tables, PUBLIC_CACHE_TTL_MS);
    res.setHeader("Cache-Control", "public, max-age=60");
    res.json(tables);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/tables", async (req, res) => {
  try {
    const body = CreateTableBody.parse(req.body);
    const [table] = await db.insert(restaurantTablesTable).values({
      tableNumber: body.tableNumber,
      name: body.name,
      capacity: body.capacity ?? 4,
    }).returning();
    clearCache("tables:");
    res.status(201).json(table);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.get("/tables/:id", async (req, res) => {
  try {
    const params = GetTableParams.parse({ id: Number(req.params.id) });
    const cacheKey = `tables:${params.id}`;
    const cached = getCached<unknown>(cacheKey);
    if (cached) {
      res.setHeader("Cache-Control", "public, max-age=60");
      res.json(cached);
      return;
    }

    const [table] = await db.select().from(restaurantTablesTable).where(eq(restaurantTablesTable.id, params.id));
    if (!table) {
      res.status(404).json({ error: "Table not found" });
      return;
    }
    setCached(cacheKey, table, PUBLIC_CACHE_TTL_MS);
    res.setHeader("Cache-Control", "public, max-age=60");
    res.json(table);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/tables/:id", async (req, res) => {
  try {
    const params = UpdateTableParams.parse({ id: Number(req.params.id) });
    const body = UpdateTableBody.parse(req.body);
    const [table] = await db.update(restaurantTablesTable)
      .set({ ...body })
      .where(eq(restaurantTablesTable.id, params.id))
      .returning();
    if (!table) {
      res.status(404).json({ error: "Table not found" });
      return;
    }
    clearCache("tables:");
    res.json(table);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.delete("/tables/:id", async (req, res) => {
  try {
    const params = DeleteTableParams.parse({ id: Number(req.params.id) });
    await db.delete(restaurantTablesTable).where(eq(restaurantTablesTable.id, params.id));
    clearCache("tables:");
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
