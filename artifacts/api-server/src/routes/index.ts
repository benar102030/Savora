import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import healthRouter from "./health";
import tablesRouter from "./tables";
import categoriesRouter from "./categories";
import menuItemsRouter from "./menu-items";
import ordersRouter from "./orders";
import employeesRouter from "./employees";
import discountsRouter from "./discounts";
import reportsRouter from "./reports";
import { requireAdminKey } from "../middlewares/adminAuth";

const router: IRouter = Router();

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const PUBLIC_WRITE_PATTERNS = [
  /^\/orders$/,
  /^\/discounts\/validate\//,
];

function adminWriteGuard(req: Request, res: Response, next: NextFunction): void {
  if (!WRITE_METHODS.has(req.method)) {
    next();
    return;
  }
  const isPublic = PUBLIC_WRITE_PATTERNS.some(p => p.test(req.path));
  if (isPublic) {
    next();
    return;
  }
  requireAdminKey(req, res, next);
}

router.use(healthRouter);
router.use(adminWriteGuard);
router.use(ordersRouter);
router.use(menuItemsRouter);
router.use(tablesRouter);
router.use(categoriesRouter);
router.use(discountsRouter);
router.use(employeesRouter);
router.use(reportsRouter);

export default router;
