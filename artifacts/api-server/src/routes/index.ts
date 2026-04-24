import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tablesRouter from "./tables";
import categoriesRouter from "./categories";
import menuItemsRouter from "./menu-items";
import ordersRouter from "./orders";
import employeesRouter from "./employees";
import discountsRouter from "./discounts";
import reportsRouter from "./reports";
import authRouter from "./auth";
import publicOrdersRouter from "./public-orders";
import requestsRouter, { publicRequestsRouter } from "./requests";
import { adminAuth } from "../middleware/admin-auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(publicOrdersRouter);
router.use(publicRequestsRouter);
router.use(adminAuth);
router.use(ordersRouter);
router.use(menuItemsRouter);
router.use(tablesRouter);
router.use(categoriesRouter);
router.use(discountsRouter);
router.use(employeesRouter);
router.use(reportsRouter);
router.use(requestsRouter);

export default router;
