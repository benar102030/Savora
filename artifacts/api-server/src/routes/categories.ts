import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { categoriesTable } from "@workspace/db";
import { CreateCategoryBody, UpdateCategoryBody, UpdateCategoryParams, DeleteCategoryParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { clearCache, getCached, setCached } from "../lib/cache";

const router: IRouter = Router();
const PUBLIC_CACHE_TTL_MS = 5 * 60 * 1000;

router.get("/categories", async (req, res) => {
  try {
    const cached = getCached<unknown[]>("categories:all");
    if (cached) {
      res.setHeader("Cache-Control", "public, max-age=60");
      res.json(cached);
      return;
    }

    const categories = await db.select().from(categoriesTable).orderBy(categoriesTable.sortOrder);
    setCached("categories:all", categories, PUBLIC_CACHE_TTL_MS);
    res.setHeader("Cache-Control", "public, max-age=60");
    res.json(categories);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/categories", async (req, res) => {
  try {
    const body = CreateCategoryBody.parse(req.body);
    const [category] = await db.insert(categoriesTable).values({
      nameKu: body.nameKu,
      nameAr: body.nameAr,
      nameEn: body.nameEn,
      icon: body.icon,
      sortOrder: body.sortOrder ?? 0,
    }).returning();
    clearCache("categories:");
    clearCache("menu-items:");
    res.status(201).json(category);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.put("/categories/:id", async (req, res) => {
  try {
    const params = UpdateCategoryParams.parse({ id: Number(req.params.id) });
    const body = UpdateCategoryBody.parse(req.body);
    const [category] = await db.update(categoriesTable)
      .set({ ...body })
      .where(eq(categoriesTable.id, params.id))
      .returning();
    if (!category) {
      res.status(404).json({ error: "Category not found" });
      return;
    }
    clearCache("categories:");
    clearCache("menu-items:");
    res.json(category);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.delete("/categories/:id", async (req, res) => {
  try {
    const params = DeleteCategoryParams.parse({ id: Number(req.params.id) });
    await db.delete(categoriesTable).where(eq(categoriesTable.id, params.id));
    clearCache("categories:");
    clearCache("menu-items:");
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
