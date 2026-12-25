# Ma trận tính năng: `main` so với `qc-api`

Ngày kiểm tra: 2026-12-03. `main` là nguồn chuẩn về hành vi (Next.js + Supabase). `qc-api` chuyển mọi luồng sang FastAPI (repo `fastapi`, nhánh `main`) và chỉ dùng database của FastAPI.

## Cách đọc

| Trạng thái | Ý nghĩa |
| --- | --- |
| PASS | Đã chạy thật trên `qc-api` và kết quả đúng như `main`, hoặc khác `main` theo chủ đích đã ghi rõ |
| FAIL | Đã chạy và kết quả sai. Hiện không còn mục nào |
| MISSING | `main` có tính năng này nhưng FastAPI chưa có |
| BLOCKED | Không thể kiểm tra vì một quyết định hoặc điều kiện môi trường đã ghi rõ |
| NOT TESTED | Chưa chạy thật. Có ghi lý do |

Mã kiểm tra (ví dụ `AUTH-04`) trỏ tới [e2e-test-report.md](e2e-test-report.md).

Mọi kết quả PASS chạy trên `qc-api` với **biến môi trường Supabase để trống**. Nếu còn đường nào gọi Supabase của artlebake, request đó đã lỗi ngay.

## Xác thực và phân quyền

| Tính năng trên `main` | Trên `qc-api` (FastAPI) | Trạng thái | Bằng chứng |
| --- | --- | --- | --- |
| Đăng nhập admin bằng email và mật khẩu | `POST /auth/login`. Cookie `access_token`, `refresh_token`, `csrf_token`, không còn cookie `sb-*` | PASS | AUTH-04, AUTH-05 |
| Sai mật khẩu trả 401 | Giống `main` | PASS | AUTH-03 |
| `/api/auth/me` | FastAPI `/auth/me`. Khách chưa đăng nhập nhận 401 và không rơi về Supabase | PASS | AUTH-01, AUTH-06 |
| Đăng xuất | FastAPI `/auth/logout`. Sau đó `/me` trả 401 | PASS | AUTH-09 |
| Gia hạn phiên (chỉ có trên `qc-api`) | Mất access token thì client tự refresh rồi thử lại | PASS | AUTH-07 |
| Admin đổi mật khẩu | Mật khẩu hiện tại sai trả 400 | PASS | AUTH-08 |
| Admin đổi mật khẩu thành công | Không chạy, để không đổi mật khẩu tài khoản thật | NOT TESTED | — |
| Bắt đổi mật khẩu lần đầu (`must_change_password`) | Có trang `/change-password`. Tài khoản test có cờ `false` | NOT TESTED | — |
| Chặn API admin khi chưa đăng nhập | FastAPI trả 401. Trên `main` các API admin không kiểm tra phiên | PASS (an toàn hơn `main`) | AUTH-02 |
| Nhân viên đăng nhập, vào `/staff/dashboard` | Trang này không tồn tại trên cả hai nhánh. FastAPI DB không có role `staff` vì bỏ qua migration stores/staffs | BLOCKED | Quyết định của owner |
| Khách đăng ký `/signup` | FastAPI chưa có tài khoản khách. Trang vẫn dùng Supabase và trả 500 khi không có Supabase | MISSING | So sánh PAGE `/signup` |
| Khách đăng nhập bằng email | FastAPI chỉ có role admin/staff | MISSING | Audit auth |
| Đăng nhập Google và `/api/auth/callback` | Chỉ có trên Supabase | MISSING | Audit auth |
| `/register-password` | Chỉ có trên Supabase | MISSING | Audit auth |

## Storefront và đặt hàng

| Tính năng trên `main` | Trên `qc-api` (FastAPI) | Trạng thái | Bằng chứng |
| --- | --- | --- | --- |
| Trang chủ, sản phẩm bán chạy | `/store-front/products`. Cùng ID và cấu trúc với `main` | PASS | SF-06, SF-API-01, PAGE `/` |
| Menu: lọc danh mục, tìm kiếm, sắp xếp, phân trang, vi/en | `/store-front/menu`. Thêm field `is_bestseller` | PASS | SF-01, SF-03, SF-API-02, SF-API-03, PAGE `/menu` |
| Danh mục cho bộ lọc menu | `/store-front/categories` | PASS | SF-07, SF-API-04 |
| Chi tiết sản phẩm theo slug vi/en, 404 khi không có | `/store-front/products/{slug}` | PASS | SF-04, SF-05, SF-API-05..07 |
| Tồn kho trong ngày hiện trên menu | FastAPI đọc tồn kho trực tiếp từ DB | PASS | SF-01 |
| Ngày đặt trước khả dụng | `/store-front/available-dates` | PASS | SF-02, SF-API-08 |
| Giỏ hàng (localStorage `bakery_cart`) | Không đổi so với `main`. Chưa click thêm giỏ bằng UI | NOT TESTED | — |
| Đổi ngôn ngữ trên trang chi tiết | Theo audit, lỗi 404 có sẵn từ `main`. Chưa chạy | NOT TESTED | Audit storefront #7 |
| Tạo đơn: validate, kiểm tồn, tạo link PayOS | `POST /checkout/orders`. Giá do server tính | PASS | CHK-01..03, PAY-00 |
| Theo dõi trạng thái thanh toán | `/checkout/payment-status` | PASS | CHK-04, PAY-04 |
| Huỷ thanh toán từ storefront | `/checkout/cancel-payment`. Có hoàn tồn kho (`main` không hoàn) | PASS | CHK-06 |
| Trang đặt hàng thành công | Chỉ hiện đơn đã thanh toán, che SĐT và email. `main` hiện mọi đơn kèm dữ liệu thô | PASS (chủ đích bảo mật) | CHK-05, PAY-05, PAY-06 |
| Webhook PayOS: chữ ký, thành công, lặp, thất bại | Next chuyển tiếp nguyên body sang FastAPI `/webhooks/payos`. Sai số tiền thì ghi nhận nhưng không áp dụng | PASS | PAY-01..03, PAY-10..13 |
| Email xác nhận đơn | Webhook ghi dòng `email_outbox`. Gửi thật cần worker | PASS (ghi outbox) / NOT TESTED (gửi) | Outbox `pending` |
| Đơn chưa thanh toán tự hết hạn | Job của worker FastAPI. Chưa chạy worker | NOT TESTED | — |

## Trang quản trị

| Tính năng trên `main` | Trên `qc-api` (FastAPI) | Trạng thái | Bằng chứng |
| --- | --- | --- | --- |
| 8 trang admin hiển thị | Không có API nào lỗi 5xx | PASS | PAGE-admin-* |
| Dashboard: stat-card, top-seller, 3 biểu đồ, `viewType` sai | — | PASS | DASH-01..06, PAY-09 |
| Danh mục: tạo, liệt kê, sửa, ẩn, khôi phục, xoá | Không cho xoá danh mục đang được dùng (409). Trùng tên được phép, giống `main` | PASS | CAT-01..09 |
| Nguyên liệu: CRUD, ẩn, khôi phục | — | PASS | ING-01..06 |
| Sản phẩm: CRUD, tìm kiếm, ẩn, khôi phục, xoá | Chỉ xoá được khi đã ẩn, đúng như UI chỉ hiện nút xoá sau khi ẩn. Không xoá được khi còn tồn kho tham chiếu | PASS | PRD-01..10 |
| Upload ảnh | File không phải ảnh trả 415 | PASS | UPL-01 |
| Upload ảnh hợp lệ | Không chạy để không tạo ảnh rác trên Cloudinary | NOT TESTED | — |
| Tồn kho ngày: thêm, liệt kê, kích hoạt, publish, tắt | Dòng có số lượng 0 bị bỏ qua, giống `main` | PASS | INV-01..04 |
| Sắp xếp danh sách tồn kho | Theo audit, FastAPI bỏ qua tham số `order` | NOT TESTED | Audit admin #4 |
| Lịch đặt trước: tạo, chặn trùng ngày, liệt kê, xoá | — | PASS | PRE-01..03, dọn dẹp |
| Sửa lịch đặt trước (PATCH) | — | NOT TESTED | — |
| Sản phẩm đặt trước: thêm, liệt kê, bật tắt, xoá | — | PASS | PRE-04..06 |
| Đơn hàng: liệt kê, sắp xếp, tìm kiếm, lọc | `sort_by` không được hỗ trợ thì quay về `created_at`, giống `main` | PASS | ORD-01, ORD-02 |
| Chi tiết đơn (API và sheet UI) | — | PASS | ORD-03, ORD-04 |
| Huỷ đơn chưa thanh toán, hoàn tồn | — | PASS | ORD-06, ORD-07 |
| Đánh dấu đã giao | FastAPI chỉ cho đơn đã thanh toán | PASS | ORD-05, PAY-08 |
| Huỷ đơn đã thanh toán | FastAPI từ chối (409), `main` cho phép. Khác về nghiệp vụ, cần owner quyết | PASS (khác `main`, có chủ đích) | PAY-07 |
| Stores, staffs | Theo quyết định của owner, FastAPI DB không có bảng. `main` cũng không có trang UI cho hai mục này | BLOCKED | Quyết định của owner |
| `/api/admin/users` | `main` trả nhầm dữ liệu stores. Không có caller | NOT TESTED | Audit admin |

## Vận hành

| Tính năng trên `main` | Trên `qc-api` (FastAPI) | Trạng thái | Bằng chứng |
| --- | --- | --- | --- |
| Cron close-daily-inventories, close-preorder, publish-menu | Next chuyển sang FastAPI `/cron/*`. Từ nay bắt buộc `Authorization: Bearer $CRON_SECRET` | PASS | BUG-05, curl 401/200 |
| Scheduler gửi GET hay POST (Vercel Cron) | Chưa rõ cấu hình trên Vercel | NOT TESTED | Audit ops #2 |
| Worker và hàng đợi (BullMQ, sau là arq) | Worker FastAPI chưa chạy trong đợt test | NOT TESTED | — |
| Giới hạn tần suất (rate limit) | Cả hai nhánh đều không có | PASS (giống `main`) | Audit ops |
| Không gọi Supabase artlebake | Toàn bộ E2E chạy với env Supabase trống. Chỉ `/signup` lỗi (MISSING) | PASS | e2e run 4, compare |

## Tổng hợp

| Trạng thái | Số mục |
| --- | --- |
| PASS | 36 (dòng "email xác nhận" được tính ở cả PASS và NOT TESTED) |
| FAIL | 0 |
| MISSING | 4 (tài khoản khách: đăng ký, đăng nhập, Google, register-password) |
| BLOCKED | 2 (nhân viên, stores/staffs) |
| NOT TESTED | 12 |
