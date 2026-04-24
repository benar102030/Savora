import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { discountCodesTable } from "@workspace/db";
import { CreateDiscountBody, DeleteDiscountParams, ValidateDiscountParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/discounts", async (req, res) => {
  try {
    const discounts = await db.select().from(discountCodesTable).orderBy(discountCodesTable.createdAt);
    res.json(discounts);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/discounts", async (req, res) => {
  try {
    const body = CreateDiscountBody.parse(req.body);
    const [discount] = await db.insert(discountCodesTable).values({
      code: body.code.toUpperCase(),
      type: body.type,
      value: String(body.value),
      maxUses: body.maxUses,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
    }).returning();
    res.status(201).json(discount);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.delete("/discounts/:id", async (req, res) => {
  try {
    const params = DeleteDiscountParams.parse({ id: Number(req.params.id) });
    await db.delete(discountCodesTable).where(eq(discountCodesTable.id, params.id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/discounts/validate/:code", async (req, res) => {
  try {
    const params = ValidateDiscountParams.parse({ code: req.params.code });
    const [discount] = await db.select().from(discountCodesTable)
      .where(eq(discountCodesTable.code, params.code.toUpperCase()));
    if (!discount || !discount.isActive) {
      res.status(404).json({ error: "Discount code not found or inactive" });
      return;
    }
    if (discount.maxUses && discount.usedCount >= discount.maxUses) {
      res.status(404).json({ error: "Discount code has reached maximum uses" });
      return;
    }
    if (discount.expiresAt && discount.expiresAt < new Date()) {
      res.status(404).json({ error: "Discount code has expired" });
      return;
    }
    res.json(discount);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
