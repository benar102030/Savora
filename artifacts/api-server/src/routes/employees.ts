import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { employeesTable } from "@workspace/db";
import { CreateEmployeeBody, UpdateEmployeeBody, UpdateEmployeeParams, DeleteEmployeeParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/employees", async (req, res) => {
  try {
    const employees = await db.select().from(employeesTable).orderBy(employeesTable.name);
    res.json(employees);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/employees", async (req, res) => {
  try {
    const body = CreateEmployeeBody.parse(req.body);
    const [employee] = await db.insert(employeesTable).values({
      name: body.name,
      role: body.role,
      phone: body.phone,
    }).returning();
    res.status(201).json(employee);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Bad request" });
  }
});

router.put("/employees/:id", async (req, res) => {
  try {
    const params = UpdateEmployeeParams.parse({ id: Number(req.params.id) });
    const body = UpdateEmployeeBody.parse(req.body);
    const [employee] = await db.update(employeesTable)
      .set({ ...body })
      .where(eq(employeesTable.id, params.id))
      .returning();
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
