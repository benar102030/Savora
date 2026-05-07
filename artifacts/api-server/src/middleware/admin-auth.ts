import { type Request, type Response, type NextFunction } from "express";

const PUBLIC_ROUTES: Array<{ method: string | null; pattern: RegExp }> = [
  { method: "GET", pattern: /^\/menu-items(?:\/popular|\/\d+)?$/ },
  { method: "GET", pattern: /^\/categories$/ },
  { method: "GET", pattern: /^\/tables(?:\/\d+)?$/ },
  { method: "GET", pattern: /^\/discounts\/validate/ },
  { method: "POST", pattern: /^\/discounts\/validate/ },
  { method: "POST", pattern: /^\/orders$/ },
  { method: "GET", pattern: /^\/orders/ },
  { method: "PATCH", pattern: /^\/orders\/\d+\/items$/ },
  { method: null, pattern: /^\/health/ },
];

export function adminAuth(req: Request, res: Response, next: NextFunction): void {
  const apiKey = process.env.ADMIN_API_KEY;
  if (!apiKey) {
    next();
    return;
  }
  const isPublic = PUBLIC_ROUTES.some(({ method, pattern }) => {
    const methodMatch = method === null || method === req.method;
    return methodMatch && pattern.test(req.path);
  });
  if (isPublic) {
    next();
    return;
  }
  const provided = req.headers["x-admin-api-key"];
  if (provided !== apiKey) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}
