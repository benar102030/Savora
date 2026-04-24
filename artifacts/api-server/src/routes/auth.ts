import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { employeesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router: IRouter = Router();

function getJwtSecret(): string {
  return process.env.JWT_SECRET || "qrmenu-dev-secret";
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
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    if (!employee.isActive) {
      res.status(401).json({ error: "Account disabled" });
      return;
    }
    const valid = await bcrypt.compare(password, employee.passwordHash);
    if (!valid) {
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
    const payload = jwt.verify(token, getJwtSecret()) as { id: number; role: string; name: string };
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
