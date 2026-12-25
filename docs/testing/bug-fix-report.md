# Báo cáo sửa lỗi

Lỗi nào sửa được bằng test đều đi theo thứ tự: viết test đỏ, sửa nhỏ nhất có thể, test xanh, rồi chạy lại toàn bộ (35 test Node, `tsc`, lint, 731 test FastAPI, E2E).

## Lỗi đã sửa trên `qc-api`

| Mã | Lỗi | Tái hiện | Nguyên nhân gốc | Sửa | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| BUG-01 | Ẩn, khôi phục, xoá danh mục, nguyên liệu, sản phẩm trả 400 khi admin bật FastAPI | UI gửi header `Content-Type: application/json` nhưng không có body | Proxy gọi `request.json()` trên body rỗng | [admin.ts](../../lib/fastapi/admin.ts): đọc `text()`, chỉ parse khi có nội dung | Unit test mới, CAT-07, PRD-06/07 |
| BUG-02 | Sheet chi tiết đơn hàng crash | FastAPI không trả `product_translations` | Sheet gọi `.product_translations.find()` trên `undefined` | Adapter luôn trả `product_translations: []`, sheet tự dùng `product_name` | Unit test, ORD-03, ORD-04 (UI) |
| BUG-03 | Danh sách đơn sắp xếp theo `full_name` trả 400 | FastAPI chỉ nhận `sort_by=created_at` | Proxy chuyển nguyên tham số | Bỏ `sort_by` không hỗ trợ, giống `main` quay về `created_at` | Unit test, ORD-01 |
| BUG-04 | Thêm tồn kho thất bại cả lô khi có một dòng số lượng 0 | UI cho nhập 0 | FastAPI yêu cầu `PositiveInt`, trong khi `main` bỏ qua dòng ≤ 0 | Proxy lọc bỏ dòng số lượng ≤ 0 | Unit test, INV-01 |
| BUG-05 | Ai cũng gọi được cron mà không cần xác thực | `curl -X POST /api/cron/close-daily-inventories` trả 200. Gọi FastAPI trực tiếp thì trả 401 | Next tự gắn `CRON_SECRET` mà không kiểm tra caller | [operations.ts](../../lib/fastapi/operations.ts): bắt buộc `Authorization: Bearer $CRON_SECRET`, so sánh bằng `timingSafeEqual`. Vercel Cron tự gửi header này | Unit test, curl 401 khi thiếu secret, 200 khi có |
| BUG-06 | `/api/auth/me` và `/api/auth/signout` rơi về Supabase | Tắt Supabase thì `/me` trả 500 | Khi không có cookie FastAPI, route dùng Supabase | Khi bật FastAPI auth: `/me` trả 401, signout trả 200 mà không gọi Supabase | Unit test, AUTH-01, AUTH-09 |
| BUG-07 | Menu, sản phẩm, danh mục rơi về Supabase khi thiếu `is_active=true` | `/api/products/menu?search=QA` trả 500 `Database not configured` | Nhánh FastAPI chỉ chạy khi `is_active === "true"` | Đã cấu hình FastAPI thì luôn đi FastAPI (FastAPI chỉ trả dữ liệu active) | `storefront-routing.test.ts`, SF-01 |
| BUG-08 | Webhook PayOS và 3 route cron khởi tạo Supabase, BullMQ, Redis, PayOS cũ ngay khi load | Tắt Supabase thì webhook trả 500 | Import ở đầu module | Chuyển vào nhánh legacy bằng `await import(...)`, giống các route checkout | `legacy-imports.test.ts`, PAY-01..13 |

## Lỗi đã sửa ở FastAPI và môi trường

| Mã | Lỗi | Nguyên nhân gốc | Sửa | Kiểm chứng |
| --- | --- | --- | --- | --- |
| BUG-09 | Đăng nhập admin FastAPI trả 500 `Failed to login` | Model `User` cần cột `users.must_change_password`. Cột này nằm chung migration `b4e6d8f0a2c1` (stores/staffs), là migration owner đã quyết định bỏ qua | Tách cột ra migration riêng `c7a1d2e3f4b5_add_must_change_password.py` và đổi `down_revision` của `b4e6d8f0a2c1`. Chỉ chạy tới `c7a1d2e3f4b5`, không tạo stores/staffs | Cập nhật `test_identity_migration.py`, 731 test pass, AUTH-04 |
| BUG-10 | Dev server `qc-api` (port 3001) âm thầm dùng Supabase cho auth, admin, checkout và cron | `.env` chỉ có `FASTAPI_BASE_URL`, các cờ khác mặc định tắt | Owner chọn bật cờ trong `.env.local` (file không commit). Bản cũ được backup | So sánh cookie và log: trước sửa có `sb-*` và 0 request login tới FastAPI, sau sửa có cookie FastAPI |
| — | Mật khẩu admin FastAPI khác mật khẩu Supabase | Hai hệ thống lưu mật khẩu riêng | Theo yêu cầu owner, đặt lại hash argon2 cho tài khoản admin trong DB FastAPI | AUTH-04 |

## Test thêm mới

- `lib/fastapi/admin.test.ts`: 4 test (BUG-01..04).
- `lib/fastapi/operations.test.ts`: 1 test, và cập nhật các test cũ để truyền request có secret (BUG-05).
- `lib/fastapi/auth.test.ts`: 1 test (BUG-06).
- `lib/fastapi/storefront-routing.test.ts`: test mới (BUG-07).
- `lib/fastapi/legacy-imports.test.ts`: test mới (BUG-08).
- FastAPI `tests/integration/test_identity_migration.py`: thêm bước downgrade qua migration mới tách (BUG-09).

## Chưa sửa (cần quyết định hoặc ngoài phạm vi)

| Vấn đề | Lý do chưa sửa |
| --- | --- |
| Tài khoản khách: đăng ký, đăng nhập, Google, register-password vẫn dùng Supabase | FastAPI chưa có tính năng này (plan 0015). Owner cần chọn: xây ở FastAPI, hoặc tạm ẩn các trang này trên `qc-api` |
| Các route chỉ dùng Supabase và không có caller: `/api/cart/**`, `/api/store-inventories`, `/api/auth/callback`, cùng các nhánh legacy trong mọi route | Muốn bỏ hẳn các nhánh legacy cần owner đồng ý, vì đây là một thay đổi lớn |
| Admin không huỷ được đơn đã thanh toán; chỉ đơn đã thanh toán mới đánh dấu giao được | Đây là luật nghiệp vụ của FastAPI, khác `main`. Owner cần quyết |
| `/staff/dashboard` không tồn tại | Lỗi có sẵn từ `main`. Không có role staff |
| Đổi ngôn ngữ ở trang chi tiết trả 404 | Lỗi có sẵn từ `main` |
| Sắp xếp tồn kho bị bỏ qua; thông báo lỗi từ FastAPI bị thay bằng câu chung chung; danh sách tồn kho và đặt trước gọi mỗi sản phẩm một request (N+1) | Ảnh hưởng nhỏ. Ghi lại để làm sau |
| Webhook trả 503 khi bật `FASTAPI_CHECKOUT_ENABLED` mà thiếu `FASTAPI_BASE_URL` | Không xảy ra với cấu hình hiện tại |
