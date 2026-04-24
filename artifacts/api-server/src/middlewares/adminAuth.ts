import { type Request, type Response, type NextFunction } from "express";

const ADMIN_API_KEY = process.env.ADMIN_API_KEY;

if (!ADMIN_API_KEY) {
  throw new Error("ADMIN_API_KEY environment variable is required but not set");
}

export function requireAdminKey(req: Request, res: Response, next: NextFunction): void {
  const key = req.headers["x-admin-key"] as string | undefined;
  if (!key || key !== ADMIN_API_KEY) {
    res.status(401).json({ error: "Unauthorized: valid x-admin-key header required" });
    return;
  }
  next();
}
