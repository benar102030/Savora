import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { ingredientsTable, menuItemIngredientsTable } from "@workspace/db";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod/v4";

const router: IRouter = Router();

const IngredientBody = z.object({
  nameKu: z.string().min(1),
  nameAr: z.string().min(1),
  nameEn: z.string().min(1),
  unit: z.string().min(1).default("g"),
  stockQuantity: z.coerce.number().min(0).default(0),
  lowStockThreshold: z.coerce.number().min(0).default(0),
  isActive: z.boolean().default(true),
});

const UpdateIngredientBody = IngredientBody.partial();

const RecipeBody = z.object({
  ingredients: z.array(z.object({
    ingredientId: z.coerce.number().int().positive(),
    quantityRequired: z.coerce.number().positive(),
  })),
});

router.get("/ingredients", async (_req, res) => {
  try {
    const rows = await db.select().from(ingredientsTable).orderBy(ingredientsTable.nameEn);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/ingredients", async (req, res) => {
  try {
    const body = IngredientBody.parse(req.body);
    const [created] = await db.insert(ingredientsTable).values({
      ...body,
      stockQuantity: String(body.stockQuantity),
      lowStockThreshold: String(body.lowStockThreshold),
    }).returning();
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: "Bad request" });
  }
});

router.put("/ingredients/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const body = UpdateIngredientBody.parse(req.body);
    const updateData: Partial<typeof ingredientsTable.$inferInsert> = {};
    if (body.nameKu !== undefined) updateData.nameKu = body.nameKu;
    if (body.nameAr !== undefined) updateData.nameAr = body.nameAr;
    if (body.nameEn !== undefined) updateData.nameEn = body.nameEn;
    if (body.unit !== undefined) updateData.unit = body.unit;
    if (body.isActive !== undefined) updateData.isActive = body.isActive;
    if (body.stockQuantity !== undefined) updateData.stockQuantity = String(body.stockQuantity);
    if (body.lowStockThreshold !== undefined) updateData.lowStockThreshold = String(body.lowStockThreshold);

    const [updated] = await db.update(ingredientsTable).set(updateData).where(eq(ingredientsTable.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: "Ingredient not found" });
      return;
    }
    res.json(updated);
  } catch {
    res.status(400).json({ error: "Bad request" });
  }
});

router.delete("/ingredients/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(menuItemIngredientsTable).where(eq(menuItemIngredientsTable.ingredientId, id));
    await db.delete(ingredientsTable).where(eq(ingredientsTable.id, id));
    res.status(204).send();
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/menu-items/:id/ingredients", async (req, res) => {
  try {
    const menuItemId = Number(req.params.id);
    const rows = await db
      .select({
        id: menuItemIngredientsTable.id,
        menuItemId: menuItemIngredientsTable.menuItemId,
        ingredientId: menuItemIngredientsTable.ingredientId,
        quantityRequired: menuItemIngredientsTable.quantityRequired,
        ingredient: ingredientsTable,
      })
      .from(menuItemIngredientsTable)
      .leftJoin(ingredientsTable, eq(menuItemIngredientsTable.ingredientId, ingredientsTable.id))
      .where(eq(menuItemIngredientsTable.menuItemId, menuItemId));

    res.json(rows);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/menu-items/:id/ingredients", async (req, res) => {
  try {
    const menuItemId = Number(req.params.id);
    const body = RecipeBody.parse(req.body);
    const ingredientIds = body.ingredients.map((item) => item.ingredientId);

    if (ingredientIds.length > 0) {
      const existing = await db
        .select({ id: ingredientsTable.id })
        .from(ingredientsTable)
        .where(inArray(ingredientsTable.id, ingredientIds));
      if (existing.length !== ingredientIds.length) {
        res.status(400).json({ error: "One or more ingredients do not exist" });
        return;
      }
    }

    await db.transaction(async (tx) => {
      await tx.delete(menuItemIngredientsTable).where(eq(menuItemIngredientsTable.menuItemId, menuItemId));
      if (body.ingredients.length > 0) {
        await tx.insert(menuItemIngredientsTable).values(
          body.ingredients.map((item) => ({
            menuItemId,
            ingredientId: item.ingredientId,
            quantityRequired: String(item.quantityRequired),
          })),
        );
      }
    });

    const rows = await db
      .select({
        id: menuItemIngredientsTable.id,
        menuItemId: menuItemIngredientsTable.menuItemId,
        ingredientId: menuItemIngredientsTable.ingredientId,
        quantityRequired: menuItemIngredientsTable.quantityRequired,
        ingredient: ingredientsTable,
      })
      .from(menuItemIngredientsTable)
      .leftJoin(ingredientsTable, eq(menuItemIngredientsTable.ingredientId, ingredientsTable.id))
      .where(and(eq(menuItemIngredientsTable.menuItemId, menuItemId)));

    res.json(rows);
  } catch {
    res.status(400).json({ error: "Bad request" });
  }
});

export default router;
