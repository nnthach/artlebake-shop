import assert from "node:assert/strict";
import test from "node:test";

import { canCancelOrder, canMarkDelivered } from "../../utils/order-actions";

const cases = [
  // status, payment_status, can deliver, can cancel
  ["pending", "unpaid", false, true],
  ["confirmed", "paid", true, false],
  ["delivered", "paid", false, false],
  ["cancelled", "failed", false, false],
  ["confirmed", "refunded", false, false],
] as const;

for (const [status, payment_status, deliver, cancel] of cases) {
  test(`order actions for ${status} + ${payment_status}`, () => {
    const created_at = new Date().toISOString();
    const order = { status, payment_status, payment_method: "payos", created_at };
    assert.equal(canMarkDelivered(order), deliver);
    assert.equal(canCancelOrder(order), cancel);
  });
}

test("an order paid at the store can be cancelled only on the day it was created", () => {
  const order = {
    status: "confirmed",
    payment_status: "paid",
    payment_method: "in_store",
    created_at: new Date().toISOString(),
  };
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  assert.equal(canCancelOrder(order), true);
  assert.equal(canMarkDelivered(order), true);
  assert.equal(canCancelOrder({ ...order, created_at: yesterday }), false);
  assert.equal(canCancelOrder({ ...order, status: "delivered" }), false);
});
