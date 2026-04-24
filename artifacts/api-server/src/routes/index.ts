import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tablesRouter from "./tables";
import categoriesRouter from "./categories";
import menuItemsRouter from "./menu-items";
import ordersRouter from "./orders";
import employeesRouter from "./employees";
import discountsRouter from "./discounts";
import reportsRouter from "./reports";

const router: IRouter = Router();

router.use(healthRouter);
router.use(tablesRouter);
router.use(categoriesRouter);
router.use(menuItemsRouter);
router.use(ordersRouter);
router.use(employeesRouter);
router.use(discountsRouter);
router.use(reportsRouter);

export default router;
