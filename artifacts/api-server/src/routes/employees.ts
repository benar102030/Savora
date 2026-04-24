import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { employeesTable } from "@workspace/db";
import { UpdateEmployeeParams, DeleteEmployeeParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

const router: IRouter = Router();

const VALID_ROLES = ["admin", "kitchen", "waiter"] as const;
type Role = typeof VALID_ROLES[number];

function parseRole(v: unknown): Role | null {
  return VALID_ROLES.includes(v as Role) ? (v as Role) : null;
}

router.get("/employees", async (req, res) => {
  try {
    const employees = await db
      .select({
        id: employeesTable.id,
        name: employeesTable.name,
        role: employeesTable.role,
        phone: employeesTable.phone,
        username: employeesTable.username,
        isActive: employeesTable.isActive,
        createdAt: employeesTable.createdAt,
      })
      .from(employeesTable)
      .orderBy(employeesTable.name);
    res.json(employees);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/employees", async (req, res) => {
  try {
    const { name, role, phone, username, password } = req.body;
    if (!name || !role) {
      res.status(400).json({ error: "Name and role are required" });
      return;
    }
    const parsedRole = parseRole(role);
    if (!parsedRole) {
      res.status(400).json({ error: "Invalid role" });
      return;
    }
    let passwordHash: string | undefined;
    if (password) {
      passwordHash = await bcrypt.hash(String(password), 10);
    }
    const [employee] = await db.insert(employeesTable).values({
      name: String(name),
      role: parsedRole,
      phone: phone ? String(phone) : undefined,
      username: username ? String(username) : undefined,
      passwordHash,
    }).returning({
      id: employeesTable.id,
      name: employeesTable.name,
      role: employeesTable.role,
      phone: employeesTable.phone,
      username: employeesTable.username,
      isActive: employeesTable.isActive,
      createdAt: employeesTable.createdAt,
    });
    res.status(201).json(employee);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.put("/employees/:id", async (req, res) => {
  try {
    const params = UpdateEmployeeParams.parse({ id: Number(req.params.id) });
    const { name, role, phone, isActive, username, password } = req.body;
    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = String(name);
    if (role !== undefined) {
      const parsedRole = parseRole(role);
      if (!parsedRole) {
        res.status(400).json({ error: "Invalid role" });
        return;
      }
      updateData.role = parsedRole;
    }
    if (phone !== undefined) updateData.phone = phone ? String(phone) : null;
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);
    if (username !== undefined) updateData.username = username ? String(username) : null;
    if (password) {
      updateData.passwordHash = await bcrypt.hash(String(password), 10);
    }
    const [employee] = await db.update(employeesTable)
      .set(updateData)
      .where(eq(employeesTable.id, params.id))
      .returning({
        id: employeesTable.id,
        name: employeesTable.name,
        role: employeesTable.role,
        phone: employeesTable.phone,
        username: employeesTable.username,
        isActive: employeesTable.isActive,
        createdAt: employeesTable.createdAt,
      });
    if (!employee) {
      res.status(404).json({ error: "Employee not found" });
      return;
    }
    res.json(employee);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.delete("/employees/:id", async (req, res) => {
  try {
    const params = DeleteEmployeeParams.parse({ id: Number(req.params.id) });
    await db.delete(employeesTable).where(eq(employeesTable.id, params.id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
