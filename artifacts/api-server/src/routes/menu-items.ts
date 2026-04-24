import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { menuItemsTable, categoriesTable } from "@workspace/db";
import {
  CreateMenuItemBody, UpdateMenuItemBody, UpdateMenuItemParams, DeleteMenuItemParams,
  GetMenuItemParams, ListMenuItemsQueryParams
} from "@workspace/api-zod";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/menu-items", async (req, res) => {
  try {
    const query = ListMenuItemsQueryParams.parse(req.query);
    const conditions = [];
    if (query.categoryId !== undefined) conditions.push(eq(menuItemsTable.categoryId, query.categoryId));
    if (query.available !== undefined) conditions.push(eq(menuItemsTable.isAvailable, query.available));

    const items = await db
      .select({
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
      })
      .from(menuItemsTable)
      .leftJoin(categoriesTable, eq(menuItemsTable.categoryId, categoriesTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(menuItemsTable.sortOrder);

    res.json(items);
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
      sortOrder: body.sortOrder ?? 0,
    }).returning();

    const [fullItem] = await db
      .select({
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
      })
      .from(menuItemsTable)
      .leftJoin(categoriesTable, eq(menuItemsTable.categoryId, categoriesTable.id))
      .where(eq(menuItemsTable.id, item.id));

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
      .select({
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
      })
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
    if (body.sortOrder !== undefined) updateData.sortOrder = body.sortOrder;

    const [item] = await db.update(menuItemsTable).set(updateData).where(eq(menuItemsTable.id, params.id)).returning();
    if (!item) {
      res.status(404).json({ error: "Menu item not found" });
      return;
    }

    const [fullItem] = await db
      .select({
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
      })
      .from(menuItemsTable)
      .leftJoin(categoriesTable, eq(menuItemsTable.categoryId, categoriesTable.id))
      .where(eq(menuItemsTable.id, params.id));

    res.json(fullItem);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.delete("/menu-items/:id", async (req, res) => {
  try {
    const params = DeleteMenuItemParams.parse({ id: Number(req.params.id) });
    await db.delete(menuItemsTable).where(eq(menuItemsTable.id, params.id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
