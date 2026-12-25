# Báo cáo xác minh cuối

Ngày: 2026-12-03. Nhánh: `qc-api` (artlebake) và `main` (fastapi). Nhánh `main` của artlebake không bị sửa.

## Kết luận

Mọi tính năng của `main` mà FastAPI có tương ứng đều chạy được trên `qc-api` và không gọi Supabase của artlebake. Kết luận dựa trên:
- 79/79 bước E2E chính và 14/14 bước thanh toán, chạy khi env Supabase để trống.
- Dữ liệu storefront khớp `main` theo ID và cấu trúc.
- Không có API lỗi 5xx và không có page error.

Còn thiếu nhóm **tài khoản khách hàng** (đăng ký, đăng nhập khách, Google, register-password), vì FastAPI chưa có tính năng này. Trang `/signup` trên `qc-api` vẫn dùng Supabase.

## Lệnh xác minh cuối cùng

| Lệnh | Kết quả |
| --- | --- |
| `node --import tsx --test lib/fastapi/*.test.ts` | 35 pass, 0 fail |
| `npx tsc --noEmit` | Sạch |
| `npm run lint` | 0 lỗi, 2 warning có sẵn từ trước |
| FastAPI `pytest` (toàn bộ, testcontainers) | 731 pass |
| Playwright `e2e.mjs` (lần chạy 4, sau mọi bản sửa) | 79 PASS, 0 FAIL, 0 BLOCKED |
| Playwright `e2e-paid.mjs` | 14 PASS |
| Playwright `compare.mjs` (`main` so với `qc-api`) | Khớp, trừ `/signup` |

## Trạng thái dữ liệu và môi trường sau khi test

- DB FastAPI ở revision `c7a1d2e3f4b5`. Không có bảng stores/staffs, đúng theo quyết định của owner.
- Dữ liệu test đã xoá hết. DB còn 5 sản phẩm, 3 danh mục, 8 nguyên liệu, 0 đơn hàng, 0 email outbox. Đã xoá cache Redis `fastapi:cache:*`.
- `.env.local` của `qc-api` đã bật `FASTAPI_AUTH_ENABLED`, `FASTAPI_ADMIN_ENABLED`, `FASTAPI_CHECKOUT_ENABLED`, `FASTAPI_CRON_ENABLED` và thêm `CRON_SECRET`. File này không được commit.
- Mật khẩu FastAPI của tài khoản admin đã đặt lại theo yêu cầu owner.

## Việc owner cần làm hoặc quyết định

1. Tài khoản khách: xây ở FastAPI (plan 0015), hoặc tạm ẩn `/signup` và đăng nhập khách trên `qc-api`.
2. Luật huỷ đơn đã thanh toán và luật đánh dấu đã giao của FastAPI có khác `main`. Giữ luật của FastAPI hay theo `main`?
3. Muốn chạy email xác nhận và job hết hạn đơn thì cần chạy worker FastAPI (`python -m app.worker`).
4. Không chạy hai `next dev` trên cùng một thư mục, vì cache `.next` sẽ hỏng.
5. Nên đổi mật khẩu admin `123456789`. Mật khẩu này yếu và đã được gửi qua kênh chat.
