import assert from "node:assert/strict";
import test from "node:test";

import { deliveryWardNames } from "../../hooks/useDeliveryWards";

test("only wards of the city before the merger are offered, in Vietnamese order", () => {
  const wards = [
    { code: 25942, name: "Phường Dĩ An" },
    { code: 26732, name: "Đặc khu Côn Đảo" },
    { code: 27676, name: "Xã Thạnh An" },
    { code: 26740, name: "Phường Sài Gòn" },
    { code: 26737, name: "Phường Tân Định" },
    { code: 27442, name: "Phường Bình Đông" },
  ];
  assert.deepEqual(deliveryWardNames(wards), [
    "Phường Bình Đông",
    "Phường Sài Gòn",
    "Phường Tân Định",
    "Xã Thạnh An",
  ]);
});
