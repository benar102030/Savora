import { Router, type IRouter } from "express";
import { z } from "zod/v4";
import { db, orderReviewsTable, ordersTable } from "@workspace/db";
import { desc, eq, sql } from "drizzle-orm";

export const publicReviewsRouter: IRouter = Router();
const router: IRouter = Router();

const CreateReviewBody = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

publicReviewsRouter.post("/orders/:id/review", async (req, res) => {
  try {
    const orderId = z.coerce.number().int().positive().parse(req.params.id);
    const body = CreateReviewBody.parse(req.body);

    const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, orderId));
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    if (order.status !== "delivered") {
      res.status(400).json({ error: "Reviews can only be submitted after delivery" });
      return;
    }

    const [review] = await db
      .insert(orderReviewsTable)
      .values({
        orderId,
        tableId: order.tableId,
        rating: body.rating,
        comment: body.comment || undefined,
      })
      .onConflictDoUpdate({
        target: orderReviewsTable.orderId,
        set: {
          rating: body.rating,
          comment: body.comment || null,
          createdAt: new Date(),
        },
      })
      .returning();

    res.status(201).json(review);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Invalid review" });
  }
});

router.get("/reviews", async (req, res) => {
  try {
    const reviews = await db
      .select({
        id: orderReviewsTable.id,
        orderId: orderReviewsTable.orderId,
        tableId: orderReviewsTable.tableId,
        tableNumber: ordersTable.tableNumber,
        rating: orderReviewsTable.rating,
        comment: orderReviewsTable.comment,
        createdAt: orderReviewsTable.createdAt,
      })
      .from(orderReviewsTable)
      .leftJoin(ordersTable, eq(orderReviewsTable.orderId, ordersTable.id))
      .orderBy(desc(orderReviewsTable.createdAt));

    res.json(reviews);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/reviews", async (req, res) => {
  try {
    const [summary] = await db
      .select({
        totalReviews: sql<number>`count(*)::int`,
        averageRating: sql<number>`coalesce(round(avg(${orderReviewsTable.rating})::numeric, 2), 0)::float`,
      })
      .from(orderReviewsTable);

    const recent = await db
      .select({
        id: orderReviewsTable.id,
        orderId: orderReviewsTable.orderId,
        tableNumber: ordersTable.tableNumber,
        rating: orderReviewsTable.rating,
        comment: orderReviewsTable.comment,
        createdAt: orderReviewsTable.createdAt,
      })
      .from(orderReviewsTable)
      .leftJoin(ordersTable, eq(orderReviewsTable.orderId, ordersTable.id))
      .orderBy(desc(orderReviewsTable.createdAt))
      .limit(8);

    res.json({
      totalReviews: summary?.totalReviews ?? 0,
      averageRating: summary?.averageRating ?? 0,
      recent,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
