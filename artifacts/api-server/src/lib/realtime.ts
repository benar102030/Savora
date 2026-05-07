import type { Response } from "express";

type RealtimeEvent =
  | "connected"
  | "order:created"
  | "order:updated"
  | "request:created"
  | "request:updated";

type RealtimePayload = Record<string, unknown>;

const clients = new Set<Response>();

function writeEvent(res: Response, event: RealtimeEvent, payload: RealtimePayload) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

export function addRealtimeClient(res: Response) {
  clients.add(res);
  writeEvent(res, "connected", { at: new Date().toISOString() });

  res.on("close", () => {
    clients.delete(res);
  });
}

export function broadcastRealtime(event: RealtimeEvent, payload: RealtimePayload) {
  for (const client of clients) {
    writeEvent(client, event, payload);
  }
}

setInterval(() => {
  for (const client of clients) {
    client.write(": keepalive\n\n");
  }
}, 25_000).unref();
