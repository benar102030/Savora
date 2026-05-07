import { Router, type IRouter, type Response } from "express";
import { db } from "@workspace/db";
import { employeesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router: IRouter = Router();
type UserRole = "admin" | "kitchen" | "waiter";

type AuthPayload = {
  id: number;
  role: UserRole;
  name: string;
  username?: string;
  devAuth?: boolean;
};

const devUsers: Array<{ id: number; name: string; role: UserRole; username: string; password: string }> = [
  {
    id: 1,
    name: "Local Admin",
    role: "admin",
    username: process.env.DEV_ADMIN_USERNAME || "admin",
    password: process.env.DEV_ADMIN_PASSWORD || "admin",
  },
  {
    id: 2,
    name: "Local Kitchen",
    role: "kitchen",
    username: process.env.DEV_KITCHEN_USERNAME || "kitchen",
    password: process.env.DEV_KITCHEN_PASSWORD || "kitchen",
  },
  {
    id: 3,
    name: "Local Waiter",
    role: "waiter",
    username: process.env.DEV_WAITER_USERNAME || "waiter",
    password: process.env.DEV_WAITER_PASSWORD || "waiter",
  },
];

function getJwtSecret(): string {
  return process.env.JWT_SECRET || "qrmenu-dev-secret";
}

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

function getDevUser(username: string, password: string) {
  if (isProduction()) return undefined;
  return devUsers.find((user) => user.username === username && user.password === password);
}

function sendDevLogin(res: Response, devUser: NonNullable<ReturnType<typeof getDevUser>>) {
  const token = jwt.sign(
    { id: devUser.id, role: devUser.role, name: devUser.name, username: devUser.username, devAuth: true },
    getJwtSecret(),
    { expiresIn: "7d" },
  );
  res.json({
    token,
    employee: {
      id: devUser.id,
      name: devUser.name,
      role: devUser.role,
      username: devUser.username,
    },
  });
}

router.post("/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: "Username and password required" });
      return;
    }
    const [employee] = await db
      .select()
      .from(employeesTable)
      .where(eq(employeesTable.username, username))
      .limit(1);

    if (!employee || !employee.passwordHash) {
      const devUser = getDevUser(String(username), String(password));
      if (devUser) {
        sendDevLogin(res, devUser);
        return;
      }
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    if (!employee.isActive) {
      res.status(401).json({ error: "Account disabled" });
      return;
    }
    const valid = await bcrypt.compare(password, employee.passwordHash);
    if (!valid) {
      const devUser = getDevUser(String(username), String(password));
      if (devUser) {
        sendDevLogin(res, devUser);
        return;
      }
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const token = jwt.sign(
      { id: employee.id, role: employee.role, name: employee.name },
      getJwtSecret(),
      { expiresIn: "7d" }
    );
    res.json({
      token,
      employee: {
        id: employee.id,
        name: employee.name,
        role: employee.role,
        username: employee.username,
      },
    });
  } catch (err) {
    const devUser = getDevUser(String(req.body?.username ?? ""), String(req.body?.password ?? ""));
    if (devUser) {
      req.log.warn({ err }, "Database unavailable; using local development login");
      sendDevLogin(res, devUser);
      return;
    }

    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/auth/me", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({ error: "No token" });
      return;
    }
    const token = authHeader.slice(7);
    const payload = jwt.verify(token, getJwtSecret()) as AuthPayload;
    if (payload.devAuth && !isProduction()) {
      res.json({
        employee: {
          id: payload.id,
          name: payload.name,
          role: payload.role,
          username: payload.username ?? null,
        },
      });
      return;
    }

    const [employee] = await db
      .select({
        id: employeesTable.id,
        name: employeesTable.name,
        role: employeesTable.role,
        username: employeesTable.username,
        isActive: employeesTable.isActive,
      })
      .from(employeesTable)
      .where(eq(employeesTable.id, payload.id))
      .limit(1);
    if (!employee || !employee.isActive) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    res.json({ employee });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

export default router;
