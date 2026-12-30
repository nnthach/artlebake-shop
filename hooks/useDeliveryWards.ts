"use client";

import { useCallback, useEffect, useState } from "react";

interface Ward {
  code: number;
  name: string;
}

export const DELIVERY_CITY = "Thành phố Hồ Chí Minh";

// Version 2 of this API has the addresses in force since July 2025: no districts.
const WARDS_URL = "https://provinces.open-api.vn/api/v2/p/79?depth=2";

// The store delivers inside the city as it was before the merger. Lower codes are
// wards of the former Binh Duong and Ba Ria - Vung Tau, Con Dao included.
const FIRST_DELIVERY_WARD_CODE = 26734;

export function deliveryWardNames(wards: Ward[]) {
  return wards
    .filter(({ code }) => code >= FIRST_DELIVERY_WARD_CODE)
    .map(({ name }) => name)
    .sort((a, b) => a.localeCompare(b, "vi"));
}

export function useDeliveryWards() {
  const [wards, setWards] = useState<string[]>([]);
  const [hasError, setHasError] = useState(false);

  const loadWards = useCallback(async () => {
    setHasError(false);
    try {
      const response = await fetch(WARDS_URL);
      if (!response.ok) throw new Error(`Wards request: ${response.status}`);
      const names = deliveryWardNames((await response.json()).wards);
      if (names.length === 0) throw new Error("Wards request: empty list");
      setWards(names);
    } catch (error) {
      console.error("Failed to fetch wards:", error);
      setHasError(true);
    }
  }, []);

  useEffect(() => {
    loadWards();
  }, [loadWards]);

  return { wards, hasError, loadWards };
}
