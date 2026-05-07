import type { Order } from "@workspace/api-client-react";
import { formatIQD } from "@/lib/format";
import { getPaymentMethodLabel } from "@/lib/payment-methods";

type OrderItem = Order["items"][number];
type ItemNameGetter = (item: OrderItem) => string;

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function asNumber(value: string | number | undefined | null) {
  return Number(value ?? 0);
}

function openTicket(title: string, body: string) {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    return;
  }

  doc.write(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(title)}</title>
        <style>
          @page { size: 80mm auto; margin: 3mm; }
          * { box-sizing: border-box; }
          body {
            width: 72mm;
            margin: 0;
            color: #111;
            font-family: Arial, "Noto Sans Arabic", sans-serif;
            font-size: 12px;
          }
          h1, h2, p { margin: 0; }
          .center { text-align: center; }
          .muted { color: #555; }
          .line { border-top: 1px dashed #111; margin: 8px 0; }
          .row { display: flex; justify-content: space-between; gap: 8px; }
          .strong { font-weight: 700; }
          .xl { font-size: 20px; font-weight: 800; }
          .lg { font-size: 16px; font-weight: 800; }
          .item { padding: 6px 0; border-bottom: 1px dotted #999; }
          .item-name { font-size: 14px; font-weight: 700; }
          .notes { margin-top: 3px; font-size: 11px; }
          .print-at { margin-top: 8px; font-size: 10px; color: #555; }
        </style>
      </head>
      <body>
        ${body}
        <script>
          window.onload = () => {
            window.focus();
            window.print();
          };
        </script>
      </body>
    </html>
  `);
  doc.close();

  setTimeout(() => iframe.remove(), 2_000);
}

function orderHeader(order: Order, title: string) {
  const serviceLabel = order.orderType === "takeaway" ? "Takeaway" : `Table ${order.tableNumber}`;
  return `
    <div class="center">
      <h1 class="lg">Savora</h1>
      <p class="strong">${escapeHtml(title)}</p>
    </div>
    <div class="line"></div>
    <div class="row"><span>Order</span><span class="strong">#${order.id}</span></div>
    <div class="row"><span>Service</span><span class="strong">${escapeHtml(serviceLabel)}</span></div>
    <div class="row"><span>Status</span><span>${escapeHtml(order.status)}</span></div>
    <div class="row"><span>Time</span><span>${escapeHtml(new Date(order.createdAt).toLocaleString())}</span></div>
  `;
}

export function printKitchenTicket(order: Order, getItemName: ItemNameGetter) {
  const items = order.items.map((item) => `
    <div class="item">
      <div class="row">
        <span class="item-name">${item.quantity} x ${escapeHtml(getItemName(item))}</span>
      </div>
      ${item.notes ? `<div class="notes">Notes: ${escapeHtml(item.notes)}</div>` : ""}
    </div>
  `).join("");

  openTicket(`Kitchen Ticket #${order.id}`, `
    ${orderHeader(order, "KITCHEN TICKET")}
    <div class="line"></div>
    ${items}
    ${order.notes ? `<div class="line"></div><p class="strong">Order Notes</p><p>${escapeHtml(order.notes)}</p>` : ""}
    <div class="line"></div>
    <div class="center xl">${order.orderType === "takeaway" ? "TAKEAWAY" : `TABLE ${order.tableNumber}`}</div>
    <p class="center print-at">Printed ${escapeHtml(new Date().toLocaleString())}</p>
  `);
}

export function printCashierReceipt(order: Order, getItemName: ItemNameGetter) {
  const rows = order.items.map((item) => {
    const lineTotal = asNumber(item.unitPrice) * item.quantity;
    return `
      <div class="item">
        <div class="row">
          <span>${item.quantity} x ${escapeHtml(getItemName(item))}</span>
          <span>${escapeHtml(formatIQD(lineTotal))}</span>
        </div>
      </div>
    `;
  }).join("");

  openTicket(`Receipt #${order.id}`, `
    ${orderHeader(order, "CASHIER RECEIPT")}
    ${order.customerName ? `<p>Customer: ${escapeHtml(order.customerName)}</p>` : ""}
    <p>Payment: ${escapeHtml(getPaymentMethodLabel(order.paymentMethod))}</p>
    <div class="line"></div>
    ${rows}
    <div class="line"></div>
    <div class="row"><span>Subtotal</span><span>${escapeHtml(formatIQD(asNumber(order.subtotal)))}</span></div>
    <div class="row"><span>Discount</span><span>${escapeHtml(formatIQD(asNumber(order.discountAmount)))}</span></div>
    <div class="row lg"><span>Total</span><span>${escapeHtml(formatIQD(asNumber(order.total)))}</span></div>
    <p class="center print-at">Printed ${escapeHtml(new Date().toLocaleString())}</p>
  `);
}
