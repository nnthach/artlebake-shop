import assert from "node:assert/strict";
import test from "node:test";
import {
  adminOrderPayload,
  orderLines,
  preorderDates,
  remainingFor,
  type SellableProduct,
  TODAY,
} from "../../utils/admin-order";
import { createShippingSchema } from "../validations/order";

const cake = (id: string, today: number, later: number): SellableProduct => ({
  id,
  name: id,
  price: 49000,
  image_url: [],
  daily: { remaining_quantity: today, available: today > 0 },
  preorder: {
    available: later > 0,
    schedules: [{ schedule_id: "s1", date: "2027-01-02", remaining_quantity: later }],
  },
});
const customer = { name: " ", phone: "", note: "" };

test("each date sells its own stock, and lines never exceed it", () => {
  const products = [cake("a", 3, 1), cake("b", 0, 5)];
  assert.equal(remainingFor(products[0], TODAY), 3);
  assert.equal(remainingFor(products[0], "s1"), 1);
  assert.equal(remainingFor({ ...products[0], price: null }, TODAY), 0);
  assert.deepEqual(preorderDates(products), [{ id: "s1", date: "2027-01-02" }]);

  const chosen = { a: 3, b: 2 };
  const quantities = (date: string) =>
    orderLines(products, chosen, date).map((line) => [line.product.id, line.quantity]);
  assert.deepEqual(quantities(TODAY), [["a", 3]]);
  assert.deepEqual(quantities("s1"), [["a", 1], ["b", 2]]);
});

test("a paid walk-in sale is handed over; an unpaid one is not", () => {
  const lines = orderLines([cake("a", 3, 0)], { a: 2 }, TODAY);
  const input = { mode: "now", date: TODAY, locale: "vi", lines, customer } as const;
  assert.deepEqual(adminOrderPayload({ ...input, payment: "in_store" }), {
    phone: "",
    note: null,
    fulfillment_method: "pickup",
    order_type: "available",
    preorder_date_id: null,
    payment_method: "in_store",
    handed_over: true,
    locale: "vi",
    items: [{ product_id: "a", quantity: 2 }],
  });
  assert.equal(adminOrderPayload({ ...input, payment: "payos" }).handed_over, false);
});

test("a later delivery uses the schedule and is not handed over", () => {
  const payload = adminOrderPayload({
    mode: "delivery",
    date: "s1",
    payment: "in_store",
    locale: "vi",
    lines: orderLines([cake("a", 0, 3)], { a: 1 }, "s1"),
    customer: { name: "Lan", phone: "0901234567", address: "1 A", city: "C", district: "D", ward: "W" },
  });
  assert.equal(payload.fulfillment_method, "delivery");
  assert.equal(payload.order_type, "preorder");
  assert.equal(payload.preorder_date_id, "s1");
  assert.equal(payload.address, "1 A");
  assert.equal(payload.handed_over, false);
});

test("contact rules: web needs email, later orders need a phone, walk-ins need nothing", () => {
  const form = (values: object) => ({
    name: "", phone: "", email: "", city: "", district: "", ward: "", address: "",
    note: "", paymentMethod: "", ...values,
  });
  const valid = (contact: "full" | "phone" | "none", values: object) =>
    createShippingSchema((key) => key, "pickup", { contact }).safeParse(form(values)).success;
  const person = { name: "Lan", phone: "0901234567" };

  assert.equal(valid("none", {}), true);
  assert.equal(valid("none", { phone: "12" }), false);
  assert.equal(valid("phone", {}), false);
  assert.equal(valid("phone", person), true);
  assert.equal(valid("full", person), false);
  assert.equal(valid("full", { ...person, email: "a@example.com" }), true);
});
