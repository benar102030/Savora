import { useEffect, useRef } from "react";

type RealtimeEventName =
  | "connected"
  | "order:created"
  | "order:updated"
  | "request:created"
  | "request:updated";

type RealtimeHandler = (event: MessageEvent<string>) => void;

type RealtimeHandlers = Partial<Record<RealtimeEventName, RealtimeHandler>>;

export function useRealtimeEvents(handlers: RealtimeHandlers) {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    const source = new EventSource("/api/events");

    const listeners = new Map<RealtimeEventName, RealtimeHandler>();
    const eventNames: RealtimeEventName[] = [
      "connected",
      "order:created",
      "order:updated",
      "request:created",
      "request:updated",
    ];

    for (const eventName of eventNames) {
      const listener: RealtimeHandler = (event) => {
        handlersRef.current[eventName]?.(event);
      };
      listeners.set(eventName, listener);
      source.addEventListener(eventName, listener);
    }

    return () => {
      for (const [eventName, listener] of listeners) {
        source.removeEventListener(eventName, listener);
      }
      source.close();
    };
  }, []);
}
