# TÀI LIỆU MÔ TẢ YÊU CẦU HỆ THỐNG (SRS) & THỰC THI THỰC TẾ

## ỨNG DỤNG QUẢN LÝ ĐẠI LÝ HỆ THỐNG SÀN (ZENTRIX AFFILIATE DASHBOARD)

---

### 1. TỔNG QUAN HỆ THỐNG

- **Mục tiêu:** Xây dựng hệ thống Web Admin Dashboard quản lý phân cấp đại lý đa tầng (F0, F1, F2), cho phép theo dõi khối lượng giao dịch (Volume), lợi nhuận thực tế, hoa hồng tích lũy, quản lý tỷ lệ chia sẻ lợi nhuận (giao kèo) và cấu hình rút tiền về ví EVM.
- **Nguyên tắc phân quyền:** Bảo mật tuyến trên, minh bạch tuyến dưới. Cấp dưới không biết cấp trên là ai; cấp trên chỉ nhìn thấy dữ liệu của các cấp thuộc nhánh mình quản lý.
- **Quản lý Role & Metadata:** Xác thực qua Clerk Auth, sử dụng `publicMetadata.tier` (`'F0'` | `'F1'` | `'F2'`) và `publicMetadata.referralCode` để phân quyền và xác định phân cấp người dùng.

---

### 2. KIẾN TRÚC PHÂN QUYỀN (ROLE & PERMISSION)

Hệ thống chia làm 3 phân cấp người dùng với quyền hạn hiển thị và điều hướng được điều khiển động:

- **F0 (Tổng Đại Lý):** Toàn quyền xem sơ đồ hệ thống từ `F0 -> F1 -> F2`. Xem và cấu hình được tỷ lệ giao kèo với F1, theo dõi tổng volume, lợi nhuận ròng sàn và hoa hồng tích lũy của tất cả nhánh bên dưới.
- **F1 (Đại Lý Cấp 1):** Chỉ xem được sơ đồ từ `F1 -> F2` trực thuộc. Hoàn toàn ẩn danh thông tin của F0. Điều chỉnh được giao kèo với các F2 do mình quản lý.
- **F2 (User Cuối / Trader):** Không hiển thị sơ đồ phân cấp.
  - _Chưa liên kết:_ Màn hình hiển thị thẻ nhập **Mã giới thiệu (Referral Code)** để kết nối với F1.
  - _Đã liên kết:_ Xem được tổng Volume giao dịch, lợi nhuận cá nhân và **Bảng chi tiết transaction** của chính mình.

---

### 3. MÔ TẢ CHI TIẾT CÁC MÀN HÌNH VÀ LUỒNG THỰC THI (PAGES & FLOWS)

#### 3.1. PAGE 1: DASHBOARD / OVERVIEW (`/dashboard/overview`)

Trang hiển thị tổng quan số liệu tài chính của tài khoản đang đăng nhập, tối ưu hóa giao diện bằng Next.js Parallel Routes (`@bar_stats` và `@pie_stats`).

- **Thẻ chỉ số chính (Key Metrics Cards):**
  1. **Tổng Volume Giao Dịch:** Hiển thị tổng doanh số giao dịch toàn hệ thống (Ví dụ: `$3,030,400`, tăng trưởng `%` so với tháng trước).
  2. **Lợi Nhuận Sàn Thực Tế:** Thống kê lợi nhuận thực tạo ra từ khối lượng giao dịch.
  3. **Hoa Hồng F0 Tích Lũy / Thu Nhập Ròng:** Số tiền hoa hồng ròng giữ lại sau khi đã khấu trừ tỷ lệ chia cho F1/F2.
  4. **Thành Viên Đại Lý & Trader:** Tổng số lượng đại lý/trader trong tuyến (Phân rã rõ số lượng F1 và F2).
- **Biểu đồ cột (Bar Graph - Recharts):**
  - Component: `BarGraph` (Slot `@bar_stats`).
  - Thống kê biến động Volume giao dịch và Lợi nhuận theo mốc thời gian (Ngày/Tuần/Tháng/Năm) với hiệu ứng tooltip khi hover.
- **Biểu đồ tròn (Pie Graph - Recharts):**
  - Component: `PieGraph` (Slot `@pie_stats`).
  - Thống kê tỷ lệ phân bổ Volume/Lợi nhuận theo từng sàn giao dịch (Exness, HFM, Vantage...) hoặc tỷ lệ đóng góp giữa F1 và F2.

---

#### 3.2. PAGE 2: QUẢN LÝ SÀN (`/dashboard/exchange-manager`)

Màn hình cốt lõi của ứng dụng. Quản lý trạng thái và bộ lọc thông qua URL Search Parameters (`exchange`, `node`) bằng thư viện `nuqs` kết hợp với **View Transitions API**.

##### Giai đoạn 1: Trạng thái chưa chọn sàn (Initial Selection State)

- Component: `ExchangeSelector`.
- Hiển thị danh sách các thẻ sàn giao dịch (Exchange Cards: Exness, HFM, Vantage...).
- Nút header **"Thêm liên kết sàn"** mở modal `LinkExchangeModal` hỗ trợ thêm liên kết mới.

##### Giai đoạn 2: Trạng thái đã kích hoạt chọn sàn (Activated Detail State)

Header trang tự động cập nhật hiển thị Tên sàn đang chọn, nút Quay lại danh sách, và Badge vai trò đang đăng nhập (`F0`, `F1`, `F2`). Giao diện chia thành 2 cột:

##### Cột Phải: Sơ đồ trực quan (Tree Diagram - React Flow)

- Component: `TreeDiagram` & `CustomTreeNode` (sử dụng `reactflow` v11).
- **Tính năng sơ đồ:**
  - Hỗ trợ Zoom, Pan, FitView tự động, tính năng Bật/Tắt chế độ toàn màn hình (Fullscreen) và Thu gọn/Mở rộng tất cả cây con (Expand/Collapse All).
  - Node tùy chỉnh (`CustomTreeNode`): Hiển thị avatar, email/label, badge vai trò, volume, % rebate và nút bấm thao tác nhanh.
  - Khi click vào bất kỳ Node nào trên sơ đồ: Cập nhật URL parameter `node=<id>`, kích hoạt làm mới dữ liệu Cột Trái.
- **Logic theo vai trò:**
  - **F0:** Hiển thị cây toàn vẹn `F0 -> F1 -> F2`. Click F1 để lọc dữ liệu F1; click F2 để chuyển sang bảng giao dịch F2.
  - **F1:** Ẩn node F0, chỉ hiển thị cây `F1 -> F2`. Click F2 để xem giao dịch F2.
  - **F2:** Thay sơ đồ bằng thẻ trạng thái liên kết (`ReferralCodeCard`).

##### Cột Trái: Chỉ số, Giao kèo & Báo cáo giao dịch (`LeftMetrics`)

- **Đối với tài khoản F0 / F1 (`TierParentView`):**
  - _Chưa chọn node con (Default):_ Hiển thị chỉ số Volume tổng, Lợi nhuận ròng, Thẻ cấu hình giao kèo (`CovenantConfigCard`) điều chỉnh tỷ lệ chia chia % hoa hồng cho các cấp bên dưới, và biểu đồ biến động theo các khung thời gian (Day/Week/Month/Year).
  - _Khi chọn một Node F1:_ Hiển thị chi tiết Volume/Lợi nhuận ròng của riêng F1 đó và bảng cấu hình tỷ lệ giao kèo riêng cho F1.
  - _Khi chọn một Node F2:_ Cột trái tự động chuyển sang **Bảng lịch sử giao dịch (`TransactionTable`)** của user F2 đó, hỗ trợ lọc theo Từ khóa và Khung thời gian (Ngày, Tháng, Quý, Năm).
- **Đối với tài khoản F2 (`TierChildrenView`):**
  - _Chưa liên kết:_ Hiển thị `ReferralCodeCard` yêu cầu nhập mã giới thiệu F1 để kích hoạt ghi nhận Volume.
  - _Đã liên kết:_ Hiển thị Volume/Lợi nhuận cá nhân và **Bảng chi tiết transaction** của chính mình.

---

#### 3.3. PAGE 3: SETTING (`/dashboard/setting`)

Quản lý thông tin bảo mật, liên kết ví nhận lợi nhuận và luồng rút tiền.

- **Cột Trái: Cấu hình ví EVM & Luồng xác thực OTP Email:**
  - Nhập địa chỉ ví Crypto EVM (`0x...`) dùng nhận lợi nhuận.
  - Luồng xác thực OTP (Đồng bộ qua `authService.requestWalletLink` & `authService.confirmWalletLink`):
    1. Nhấp nút **Lưu/Cập nhật** $\rightarrow$ Kích hoạt API gửi mã OTP 6 chữ số qua Email (có thời hạn 15 phút).
    2. Hiển thị hộp thoại/pop-up nhập mã OTP (`input-otp`).
    3. Nhập mã OTP và nhấp **Xác thực** $\rightarrow$ Hệ thống cập nhật trạng thái ví thành `active`.
- **Cột Phải: Quản lý rút tiền & Lịch sử:**
  - Thẻ thông tin số dư: **Available Balance** (Số dư khả dụng), **Pending Balance** (Đang xử lý), **Total Withdrawn** (Đã rút).
  - Form gửi yêu cầu rút tiền với kiểm tra hạn mức khả dụng.
  - **Bảng lịch sử rút tiền (Withdrawal History):** Hiển thị 10 bản ghi gần nhất (`wd-001` đến `wd-010`) gồm Trạng thái (Thành công / Đang xử lý / Thất bại), Ngày rút, Số tiền, Phí mạng, và liên kết xem/sao chép `txHash`.

---

### 4. THÔNG SỐ KỸ THUẬT VÀ KIẾN TRÚC CODEBASE (ACTUAL TECH STACK)

- **Core Framework:** Next.js 16.2.1 (App Router), React 19.2.4, TypeScript 5.7.2.
- **Styling & Components:** Tailwind CSS v4 (`@import 'tailwindcss'`), `@tailwindcss/postcss`, shadcn/ui (Radix UI primitives), Tabler Icons (`@tabler/icons-react` & registry `@/components/icons`).
- **Diagram & Charts:** `reactflow` (v11.11.4), `recharts` (v2.15.4).
- **State Management & Routing:**
  - `@tanstack/react-query` v5 cho caching & data fetching client-side.
  - `nuqs` v2 cho quản lý URL search params (`exchange`, `node`).
  - `zustand` v5 cho real-time state (`useExchangeRealtimeStore`).
  - `@tanstack/react-form` + `zod` v4 cho form management & validation.
- **Authentication & Security:** Clerk Auth (`@clerk/nextjs` v6), hỗ trợ RBAC client-side và lưu trữ thông tin Tier (`publicMetadata.tier`).
- **Proxy & i18n:**
  - Next.js 16 `src/proxy.ts` tích hợp middleware xác thực Clerk và tự động thiết lập cookie ngôn ngữ `NEXT_LOCALE`.
  - `next-intl` v4 cho đa ngôn ngữ (Tiếng Việt `vi` mặc định, Tiếng Anh `en`).
- **Service Layer Architecture:**
  - Base Service `BaseService` (`src/lib/services/base.service.ts`) xử lý HTTP requests với cơ chế **Smart Mock Fallbacks** khi Backend API offline.
  - Feature Services: `authService`, `brokerService`, `overviewService`.
  - API Gateway Proxy (`src/lib/gateway/genericProxy.ts` & `src/app/api/`) hỗ trợ BFF pattern.
- **Monitoring:** `@sentry/nextjs` v10 cho giám sát lỗi production.

---

### 5. ĐIỂM SÁNG TRẢI NGHIỆM NGƯỜI DÙNG (WOW FACTORS IMPLEMENTED)

1. **Hiệu ứng chuyển cảnh mượt mà (View Transitions API):** Chuyển đổi giữa danh sách chọn sàn và giao diện chi tiết sàn mà không làm giật lag hoặc tải lại trang.
2. **Sơ đồ cây tương tác nâng cao (React Flow Integration):** Node cây tùy chỉnh (`CustomTreeNode`) với badge vai trò phát sáng, khả năng mở rộng/thu gọn nhanh các nhánh F1, chế độ Fullscreen và tự động căn chỉnh khung hình (fitView animation).
3. **Đồng bộ hóa URL Parameter & Real-time State:** Trạng thái giao diện (sàn chọn, node chọn) được lưu trên URL nhờ `nuqs`, giúp chia sẻ liên kết trực tiếp chính xác trạng thái màn hình.
4. **Hệ thống Mock Thông Minh (Smart Fallback Architecture):** Toàn bộ service layer tích hợp sẵn dữ liệu mẫu (mock data), cho phép frontend chạy hoàn chỉnh độc lập ngay cả khi API Backend chưa khởi chạy.
