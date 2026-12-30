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
    const order = { status, payment_status };
    assert.equal(canMarkDelivered(order), deliver);
    assert.equal(canCancelOrder(order), cancel);
  });
}
