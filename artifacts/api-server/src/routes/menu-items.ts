import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { menuItemsTable, categoriesTable } from "@workspace/db";
import {
  CreateMenuItemBody, UpdateMenuItemBody, UpdateMenuItemParams, DeleteMenuItemParams,
  GetMenuItemParams, ListMenuItemsQueryParams
} from "@workspace/api-zod";
import { eq, and, sql, gt, or } from "drizzle-orm";
import { clearCache, getCached, setCached } from "../lib/cache";

const router: IRouter = Router();
const PUBLIC_CACHE_TTL_MS = 5 * 60 * 1000;

const itemSelect = {
  id: menuItemsTable.id,
  categoryId: menuItemsTable.categoryId,
  nameKu: menuItemsTable.nameKu,
  nameAr: menuItemsTable.nameAr,
  nameEn: menuItemsTable.nameEn,
  descriptionKu: menuItemsTable.descriptionKu,
  descriptionAr: menuItemsTable.descriptionAr,
  descriptionEn: menuItemsTable.descriptionEn,
  price: menuItemsTable.price,
  imageUrl: menuItemsTable.imageUrl,
  preparationTime: menuItemsTable.preparationTime,
  isAvailable: menuItemsTable.isAvailable,
  isFeatured: menuItemsTable.isFeatured,
  trackStock: menuItemsTable.trackStock,
  stockCount: menuItemsTable.stockCount,
  lowStockThreshold: menuItemsTable.lowStockThreshold,
  modifierOptions: menuItemsTable.modifierOptions,
  sortOrder: menuItemsTable.sortOrder,
  category: {
    id: categoriesTable.id,
    nameKu: categoriesTable.nameKu,
    nameAr: categoriesTable.nameAr,
    nameEn: categoriesTable.nameEn,
    icon: categoriesTable.icon,
    sortOrder: categoriesTable.sortOrder,
    isActive: categoriesTable.isActive,
  },
};

router.get("/menu-items", async (req, res) => {
  try {
    const cacheKey = `menu-items:${JSON.stringify(req.query)}`;
    const cached = getCached<unknown[]>(cacheKey);
    if (cached) {
      res.setHeader("Cache-Control", "public, max-age=60");
      res.json(cached);
      return;
    }

    const query = ListMenuItemsQueryParams.parse(req.query);
    const conditions = [];
    if (query.categoryId !== undefined) conditions.push(eq(menuItemsTable.categoryId, query.categoryId));
    if (query.available === true) {
      conditions.push(eq(menuItemsTable.isAvailable, true));
      conditions.push(or(eq(menuItemsTable.trackStock, false), gt(menuItemsTable.stockCount, 0))!);
    } else if (query.available === false) {
      conditions.push(eq(menuItemsTable.isAvailable, false));
    }

    const items = await db
      .select(itemSelect)
      .from(menuItemsTable)
      .leftJoin(categoriesTable, eq(menuItemsTable.categoryId, categoriesTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(menuItemsTable.sortOrder);

    setCached(cacheKey, items, PUBLIC_CACHE_TTL_MS);
    res.setHeader("Cache-Control", "public, max-age=60");
    res.json(items);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/menu-items/popular", async (req, res) => {
  try {
    const cached = getCached<unknown[]>("menu-items:popular");
    if (cached) {
      res.setHeader("Cache-Control", "public, max-age=60");
      res.json(cached);
      return;
    }

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const rows = await db.execute(sql`
      SELECT
        mi.id,
        mi.category_id AS "categoryId",
        mi.name_ku AS "nameKu",
        mi.name_ar AS "nameAr",
        mi.name_en AS "nameEn",
        mi.description_ku AS "descriptionKu",
        mi.description_ar AS "descriptionAr",
        mi.description_en AS "descriptionEn",
        mi.price,
        mi.image_url AS "imageUrl",
        mi.preparation_time AS "preparationTime",
        mi.is_available AS "isAvailable",
        mi.is_featured AS "isFeatured",
        mi.track_stock AS "trackStock",
        mi.stock_count AS "stockCount",
        mi.low_stock_threshold AS "lowStockThreshold",
        mi.modifier_options AS "modifierOptions",
        mi.sort_order AS "sortOrder",
        COALESCE(SUM(oi.quantity), 0) AS "orderCount"
      FROM menu_items mi
      LEFT JOIN order_items oi ON oi.menu_item_id = mi.id
      LEFT JOIN orders o ON o.id = oi.order_id AND o.created_at >= ${sevenDaysAgo}
      WHERE mi.is_available = true
        AND (mi.track_stock = false OR mi.stock_count > 0)
      GROUP BY mi.id
      HAVING COALESCE(SUM(oi.quantity), 0) > 0
      ORDER BY "orderCount" DESC
      LIMIT 5
    `);
    const data = rows.rows ?? rows;
    setCached("menu-items:popular", data, PUBLIC_CACHE_TTL_MS);
    res.setHeader("Cache-Control", "public, max-age=60");
    res.json(data);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/menu-items", async (req, res) => {
  try {
    const body = CreateMenuItemBody.parse(req.body);
    const [item] = await db.insert(menuItemsTable).values({
      categoryId: body.categoryId,
      nameKu: body.nameKu,
      nameAr: body.nameAr,
      nameEn: body.nameEn,
      descriptionKu: body.descriptionKu,
      descriptionAr: body.descriptionAr,
      descriptionEn: body.descriptionEn,
      price: String(body.price),
      imageUrl: body.imageUrl,
      preparationTime: body.preparationTime ?? 15,
      isAvailable: body.isAvailable ?? true,
      sortOrder: body.sortOrder ?? 0,
      isFeatured: body.isFeatured ?? false,
      trackStock: body.trackStock ?? false,
      stockCount: body.stockCount ?? 0,
      lowStockThreshold: body.lowStockThreshold ?? 5,
      modifierOptions: body.modifierOptions ?? "[]",
    }).returning();

    const [fullItem] = await db
      .select(itemSelect)
      .from(menuItemsTable)
      .leftJoin(categoriesTable, eq(menuItemsTable.categoryId, categoriesTable.id))
      .where(eq(menuItemsTable.id, item.id));

    clearCache("menu-items:");
    res.status(201).json(fullItem);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.get("/menu-items/:id", async (req, res) => {
  try {
    const params = GetMenuItemParams.parse({ id: Number(req.params.id) });
    const [item] = await db
      .select(itemSelect)
      .from(menuItemsTable)
      .leftJoin(categoriesTable, eq(menuItemsTable.categoryId, categoriesTable.id))
      .where(eq(menuItemsTable.id, params.id));

    if (!item) {
      res.status(404).json({ error: "Menu item not found" });
      return;
    }
    res.json(item);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/menu-items/:id", async (req, res) => {
  try {
    const params = UpdateMenuItemParams.parse({ id: Number(req.params.id) });
    const body = UpdateMenuItemBody.parse(req.body);
    const updateData: Partial<typeof menuItemsTable.$inferInsert> = {};
    if (body.categoryId !== undefined) updateData.categoryId = body.categoryId;
    if (body.nameKu !== undefined) updateData.nameKu = body.nameKu;
    if (body.nameAr !== undefined) updateData.nameAr = body.nameAr;
    if (body.nameEn !== undefined) updateData.nameEn = body.nameEn;
    if (body.descriptionKu !== undefined) updateData.descriptionKu = body.descriptionKu;
    if (body.descriptionAr !== undefined) updateData.descriptionAr = body.descriptionAr;
    if (body.descriptionEn !== undefined) updateData.descriptionEn = body.descriptionEn;
    if (body.price !== undefined) updateData.price = String(body.price);
    if (body.imageUrl !== undefined) updateData.imageUrl = body.imageUrl;
    if (body.preparationTime !== undefined) updateData.preparationTime = body.preparationTime;
    if (body.isAvailable !== undefined) updateData.isAvailable = body.isAvailable;
    if (body.isFeatured !== undefined) updateData.isFeatured = body.isFeatured;
    if (body.trackStock !== undefined) updateData.trackStock = body.trackStock;
    if (body.stockCount !== undefined) updateData.stockCount = body.stockCount;
    if (body.lowStockThreshold !== undefined) updateData.lowStockThreshold = body.lowStockThreshold;
    if (body.modifierOptions !== undefined) updateData.modifierOptions = body.modifierOptions;
    if (body.sortOrder !== undefined) updateData.sortOrder = body.sortOrder;

    const [item] = await db.update(menuItemsTable).set(updateData).where(eq(menuItemsTable.id, params.id)).returning();
    if (!item) {
      res.status(404).json({ error: "Menu item not found" });
      return;
    }

    const [fullItem] = await db
      .select(itemSelect)
      .from(menuItemsTable)
      .leftJoin(categoriesTable, eq(menuItemsTable.categoryId, categoriesTable.id))
      .where(eq(menuItemsTable.id, params.id));

    clearCache("menu-items:");
    res.json(fullItem);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.delete("/menu-items/:id", async (req, res) => {
  try {
    const params = DeleteMenuItemParams.parse({ id: Number(req.params.id) });
    const [item] = await db
      .update(menuItemsTable)
      .set({
        isAvailable: false,
        isFeatured: false,
      })
      .where(eq(menuItemsTable.id, params.id))
      .returning();

    if (!item) {
      res.status(404).json({ error: "Menu item not found" });
      return;
    }

    clearCache("menu-items:");
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
