import type { Order, UpdateOrderStatusBodyStatus } from "@workspace/api-client-react";

const ORDER_STATUS_QUEUE_KEY = "savora_offline_order_status_queue";

export interface QueuedOrderStatusUpdate {
  id: number;
  status: UpdateOrderStatusBodyStatus;
  queuedAt: number;
}

function readQueue(): QueuedOrderStatusUpdate[] {
  try {
    const raw = localStorage.getItem(ORDER_STATUS_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: QueuedOrderStatusUpdate[]) {
  localStorage.setItem(ORDER_STATUS_QUEUE_KEY, JSON.stringify(queue));
}

export function enqueueOrderStatusUpdate(id: number, status: UpdateOrderStatusBodyStatus) {
  const withoutOlderSameOrder = readQueue().filter((entry) => entry.id !== id);
  writeQueue([...withoutOlderSameOrder, { id, status, queuedAt: Date.now() }]);
}

export function getQueuedOrderStatusCount() {
  return readQueue().length;
}

export function applyOrderStatusLocally(
  orders: Order[] | undefined,
  id: number,
  status: UpdateOrderStatusBodyStatus,
) {
  return orders?.map((order) =>
    order.id === id ? { ...order, status, updatedAt: new Date().toISOString() } : order
  );
}

export async function flushQueuedOrderStatusUpdates(token: string | null) {
  const queue = readQueue();
  if (queue.length === 0) return 0;

  const remaining: QueuedOrderStatusUpdate[] = [];
  let synced = 0;

  for (const entry of queue) {
    try {
      const response = await fetch(`/api/orders/${entry.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: entry.status }),
      });

      if (!response.ok) {
        remaining.push(entry);
        continue;
      }

      synced += 1;
    } catch {
      remaining.push(entry);
    }
  }

  writeQueue(remaining);
  return synced;
}
