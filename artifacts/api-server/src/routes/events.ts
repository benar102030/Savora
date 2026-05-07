import { Router, type IRouter } from "express";
import { addRealtimeClient } from "../lib/realtime";

const router: IRouter = Router();

router.get("/events", (_req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  addRealtimeClient(res);
});

export default router;
