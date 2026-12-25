# Báo cáo kiểm thử E2E `qc-api`

Ngày chạy: 2026-12-03.

## Môi trường

| Thành phần | Cấu hình |
| --- | --- |
| `qc-api` (Next.js 14 dev, port 3000) | Bản copy working tree đặt trong thư mục tạm, có thư mục `.next` riêng. Bật `FASTAPI_AUTH/ADMIN/CHECKOUT/CRON_ENABLED=true`. Để trống `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY` và các key Supabase |
| `main` (port 3002) | Xuất bằng `git archive main`, không checkout. Chỉ crawl ẩn danh các trang public, đọc Supabase |
| FastAPI (port 8000) | `uvicorn app.main:app`. DB ở revision `c7a1d2e3f4b5`. Bật Redis cache. Không chạy worker |
| Trình duyệt | Playwright `chromium-headless-shell`, viewport 1366×900 |
| Dữ liệu test | Tên bắt đầu bằng `QA `, email `qa-checkout@example.com`. Đã xoá hết sau khi chạy. DB quay về 5 sản phẩm, 3 danh mục, 8 nguyên liệu, 0 đơn |

**Vì sao để trống env Supabase:** owner yêu cầu `qc-api` không bao giờ gọi Supabase của artlebake. Khi không có URL, mọi đường code còn gọi Supabase sẽ lỗi `supabaseUrl is required` ngay, nên kiểm tra bắt được ngay.

**Lưu ý vận hành:** chạy hai `next dev` trên cùng thư mục sẽ ghi đè cache `.next` của nhau (`Caching failed for pack: ENOENT`), làm server treo. Mỗi lần chạy song song cần một thư mục riêng.

## Test tự động có sẵn

| Bộ test | Lệnh | Kết quả |
| --- | --- | --- |
| `qc-api`, test Node | `node --import tsx --test lib/fastapi/*.test.ts` | 35/35 pass (trước đợt này là 27) |
| `qc-api`, type-check | `npx tsc --noEmit` | Sạch |
| `qc-api`, lint | `npm run lint` | 0 lỗi, 2 warning `react-hooks/exhaustive-deps` có sẵn từ trước |
| FastAPI, unit | `pytest tests/unit` | 193 pass |
| FastAPI, toàn bộ (testcontainers PostgreSQL) | `pytest` | 731 pass, cả trước và sau khi tách migration |

## Kịch bản Playwright

### E2E chính, lần chạy 4: 79/79 PASS

Không có API nào lỗi 5xx và không có page error.

| Nhóm | Mã | Nội dung |
| --- | --- | --- |
| Auth | AUTH-01..09 | `/me` ẩn danh trả 401. Ghi admin khi chưa đăng nhập bị từ chối. Sai mật khẩu trả 401. Đăng nhập qua UI vào `/admin/dashboard`. Có cookie FastAPI, không có cookie `sb-*`. `/me` trả admin FastAPI. Tự refresh khi mất access token. Đổi mật khẩu với mật khẩu cũ sai trả 400. Sau đăng xuất `/me` trả 401 |
| Trang admin | PAGE-admin-* | 8 trang tải xong, không có API 5xx |
| Dashboard | DASH-01..06 | stat-card, top-seller, 3 biểu đồ. `viewType` sai trả 400 |
| Danh mục | CAT-01..09 | Tạo; trùng tên được phép (giống `main`); liệt kê có phân trang; sửa; ẩn và khôi phục, gồm cả cách UI gọi (header JSON, body rỗng); xoá danh mục đang dùng trả 409; xoá sau khi ẩn |
| Nguyên liệu | ING-01..06 | CRUD, ẩn, khôi phục, xoá |
| Sản phẩm | PRD-01..10 | Tạo; payload sai trả 400; tìm kiếm; chi tiết en; sửa; ẩn và khôi phục; xoá sản phẩm còn được tham chiếu trả 409; xoá sản phẩm đang active trả 409; ẩn rồi xoá trả 204 |
| Tồn kho | INV-01..04 | Thêm (bỏ qua dòng số lượng 0), liệt kê, kích hoạt, publish |
| Đặt trước | PRE-01..06 | Tạo lịch, chặn trùng ngày (409), liệt kê, thêm sản phẩm, liệt kê theo lịch, tắt sản phẩm |
| Storefront | SF-01..07 | Menu hiện tồn kho thật, ngày đặt trước, ảnh Cloudinary trên menu, trang chi tiết, slug lạ trả 404, bán chạy (en), danh mục |
| Checkout | CHK-01..06 | SĐT sai trả 400; vượt tồn kho trả 409; tạo đơn có link PayOS; trạng thái `unpaid`; đơn chưa thanh toán không lộ ra ngoài (404); huỷ thanh toán |
| Đơn hàng admin | ORD-01..07 | `sort_by=full_name` vẫn trả 200; lọc và tìm kiếm; chi tiết có `product_translations`; sheet UI mở không crash; đơn chưa thanh toán không đánh dấu giao được; huỷ đơn; tồn kho được hoàn |
| Upload | UPL-01 | File text trả 415 `Unsupported file type` |

### Luồng thanh toán thành công: 14/14 PASS

Webhook được ký bằng đúng thuật toán HMAC-SHA256 của PayOS (key lấy từ env, không in ra) và gửi qua Next `/api/webhooks/payos`.

| Mã | Nội dung | Kết quả |
| --- | --- | --- |
| PAY-00 | Tạo đơn | Có `order_code` |
| PAY-01 | Chữ ký sai | 400 `{"error":-1}` |
| PAY-02 | Webhook thành công | 200 `{"error":0,"message":"success"}` |
| PAY-03 | Webhook lặp lại | 200 `Already processed` |
| PAY-04 | Trạng thái thanh toán | `paid` |
| PAY-05 | Endpoint đơn thành công | 200, SĐT hiện `090****000` |
| PAY-06 | Trang `/order/success` | Hiện mã đơn |
| PAY-07 | Admin huỷ đơn đã thanh toán | 409 (khác `main`, có chủ đích) |
| PAY-08 | Admin đánh dấu đã giao | 200 `delivered` |
| PAY-09 | Dashboard | `total_revenue` 60000 |
| PAY-10, PAY-11 | Sai số tiền | Ghi nhận `Amount mismatch`, đơn giữ `unpaid` |
| PAY-12, PAY-13 | Thanh toán thất bại | Đơn chuyển `failed`, hoàn tồn kho |

### So sánh public `main` và `qc-api`: dữ liệu khớp hoàn toàn

So sánh status, cấu trúc JSON, số phần tử và danh sách ID trên cùng một catalog:

| Mã | Endpoint | Kết quả (`main` / `qc-api`) |
| --- | --- | --- |
| SF-API-01 | `/api/products` (bán chạy) | 200/200, 4/4, cùng ID |
| SF-API-02 | `/api/products/menu` | 200/200, 5/5, cùng ID. `qc-api` có thêm `is_bestseller` |
| SF-API-03 | Menu tìm `brownie` (en) | 200/200, 2/2 |
| SF-API-04 | `/api/categories` | 200/200, 3/3 |
| SF-API-05, 06 | Chi tiết vi và en | 200/200 |
| SF-API-07 | Slug không tồn tại | 404/404 |
| SF-API-08 | available-dates | 200/200 |
| SF-API-09 | `/api/auth/me` khi chưa đăng nhập | 401/401 |
| PAGE `/`, `/menu`, `/menu/banh-brownie`, `/order`, `/signin` | Trang | Cùng status, cùng số ảnh, cùng độ dài nội dung |
| PAGE `/signup` | Trang | 200 / 500 (`supabaseUrl is required`): MISSING, xem ma trận |

## Lỗi phát hiện ở runtime và cách xử lý

| Hiện tượng | Nguyên nhân | Xử lý |
| --- | --- | --- |
| Đăng nhập admin FastAPI trả 502 | DB thiếu cột `users.must_change_password` | BUG-09 |
| Đăng nhập trên port 3001 "thành công" | Đăng nhập qua Supabase vì cờ tắt: cookie `sb-*`, FastAPI nhận 0 request `/auth/login` | BUG-10 |
| `/api/auth/me` trả 500 khi tắt Supabase | Rơi về Supabase | BUG-06 |
| Menu có `search` mà thiếu `is_active` trả 500 `Database not configured` | Rơi về Supabase | BUG-07 |
| Webhook trả 500 khi tắt Supabase | Import Supabase, BullMQ, PayOS ngay khi load module | BUG-08 |
| Cron gọi được mà không cần secret | Proxy tự gắn secret thay cho caller | BUG-05 |

Lần chạy đầu có 13 FAIL. Phần lớn do kịch bản test sai, ví dụ chưa publish tồn kho hoặc xoá sản phẩm đang active. Sau khi so lại với `main`, mình sửa kịch bản chứ không sửa app.

## Chưa kiểm tra

- Click thêm giỏ hàng và đặt hàng bằng UI. Luồng này chỉ chạy qua API, gọi `/api/order` bằng đúng payload của UI.
- Đổi ngôn ngữ trên trang chi tiết.
- Đổi mật khẩu thành công và trang bắt đổi mật khẩu lần đầu.
- Upload ảnh hợp lệ lên Cloudinary.
- Sửa lịch đặt trước.
- Worker: hết hạn đơn, gửi email thật.
- Scheduler thật trên Vercel.
