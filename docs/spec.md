# TÀI LIỆU MÔ TẢ YÊU CẦU HỆ THỐNG (SRS) & THỰC THI THỰC TẾ

## ỨNG DỤNG QUẢN LÝ ĐẠI LÝ HỆ THỐNG SÀN (ZENTRIX AFFILIATE DASHBOARD)

### Multi-Tenant White-Label Architecture & Direct Exchange Management

---

### 1. TỔNG QUAN HỆ THỐNG (SYSTEM OVERVIEW)

- **Mục tiêu:** Xây dựng hệ thống Web Admin Dashboard quản lý phân cấp đại lý đa tầng (F0, F1, F2), cho phép theo dõi khối lượng giao dịch (Volume), lợi nhuận thực tế, hoa hồng tích lũy, quản lý tỷ lệ chia sẻ lợi nhuận (giao kèo) và cấu hình rút tiền về ví EVM.
- **Mô hình Kiến trúc White-Label Multi-Tenant:**
  - Hệ thống hỗ trợ đa đối tác / đối tác nhượng quyền (Binance, OKX, Default/Custom Exchange...) trên cùng một mã nguồn duy nhất (Single Codebase Multi-Tenant).
  - Từng đối tác có thể triển khai độc lập theo Domain / Build độc lập thông qua biến môi trường `NEXT_PUBLIC_APP_TENANT` hoặc `APP_TENANT`.
  - Mỗi Tenant sở hữu toàn bộ nhận diện thương hiệu riêng biệt (Brand Name, Tagline, Logo Light/Dark, Favicon, Color Tokens `theme.css`), cấu hình sàn giao dịch mặc định (`exchange.id`, `name`, `defaultCurrency`, `authRequirement`), và cơ chế xác thực riêng biệt.
- **Nguyên tắc phân quyền:** Bảo mật tuyến trên, minh bạch tuyến dưới. Cấp dưới không biết cấp trên là ai; cấp trên chỉ nhìn thấy dữ liệu của các cấp thuộc nhánh mình quản lý.
- **Quản lý Role & Metadata:** Xác thực qua tầng Auth Abstraction (`AuthUser`), đồng bộ với Native Go Auth (`auth-svc`) hoặc Keycloak SSO, sử dụng claims `tier` (`'F0'` | `'F1'` | `'F2'`) và `referralCode` để phân quyền và xác định phân cấp người dùng.

---

### 2. KIẾN TRÚC PHÂN QUYỀN (ROLE & PERMISSION)

Hệ thống chia làm 3 phân cấp người dùng với quyền hạn hiển thị và điều hướng được điều khiển động:

- **F0 (Tổng Đại Lý):** Toàn quyền xem sơ đồ hệ thống từ `F0 -> F1 -> F2`. Xem và cấu hình được tỷ lệ giao kèo với F1, theo dõi tổng volume, lợi nhuận ròng sàn và hoa hồng tích lũy của tất cả nhánh bên dưới.
- **F1 (Đại Lý Cấp 1):** Chỉ xem được sơ đồ từ `F1 -> F2` trực thuộc. Hoàn toàn ẩn danh thông tin của F0. Điều chỉnh được giao kèo với các F2 do mình quản lý.
- **F2 (User Cuối / Trader):** Không hiển thị sơ đồ phân cấp.
  - Xem được mã giới thiệu của tuyến trên, tổng Volume giao dịch, lợi nhuận cá nhân và **Bảng chi tiết transaction** của chính mình.

#### 2.1. Client-Side RBAC Navigation Filtering

Menu điều hướng (Sidebar, Header Nav, Cmd+K Bar) được lọc ngay tại client bằng hook `useFilteredNavGroups()` (`src/hooks/use-nav.ts`) dựa trên claim `tier` từ `useAppUser()`:

```typescript
// src/hooks/use-nav.ts - Ma trận quyền hạn theo Tier
const TIER_PERMISSIONS: Record<string, string[]> = {
  F0: [
    'f0:set_rate_f1',
    'f0:view_f1_list',
    'f0:view_f1_volumes',
    'f0:view_f2_list',
    'f0:view_f2_volumes'
  ],
  F1: ['f1:set_rate_f2', 'f1:view_f2_list', 'f1:view_f2_volumes'],
  F2: ['f2:view_own_volume']
};
```

> **Nguyên tắc cốt lõi:** Lọc điều hướng ở Client là tầng trải nghiệm người dùng (UX layer, zero UI flash), không thay thế bảo mật server. Các Route Handler BFF và backend Go microservices luôn kiểm tra JWT token để thực thi phân quyền thật sự.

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
  - Thống kê tỷ lệ phân bổ Volume/Lợi nhuận theo từng sàn giao dịch hoặc tỷ lệ đóng góp giữa F1 và F2.

---

#### 3.2. PAGE 2: QUẢN LÝ SÀN TRỰC TIẾP (`/dashboard/exchange-manager`)

Màn hình cốt lõi của ứng dụng. Trong kiến trúc White-Label Multi-Tenant, người dùng khi điều hướng đến `/dashboard/exchange-manager` sẽ **truy cập trực tiếp vào sàn giao dịch được cấu hình cho Tenant hiện tại (`tenant.exchange.id`)**, loại bỏ hoàn toàn lưới chọn sàn thủ công (`ExchangeSelector`) lỗi thời.

Trạng thái node chọn lọc được quản lý linh hoạt qua URL Search Parameters (`node`) bằng thư viện `nuqs` kết hợp với **View Transitions API**.

##### Cấu trúc màn hình chi tiết sàn (ExchangeDetailContent):

Header trang tự động hiển thị Tên sàn Tenant (`tenant.exchange.name`) và Badge vai trò hiện tại (`ĐẠI LÝ: F0 / F1 / F2`). Giao diện chia thành 2 cột tương tác:

##### Cột Trái: Cây đại lý dạng Thư mục mở rộng (Affiliate Tree Directory)

- Component: `AffiliateTreeDirectory` & `AffiliateTreeNode`.
- **Tính năng thư mục:**
  - **Tìm kiếm thời gian thực:** Ô tìm kiếm hỗ trợ lọc nhanh theo Tên, Email hoặc Node ID của thành viên.
  - **Điều khiển thu phóng nhánh:** Nút Bấm **Mở rộng (Expand All)** và **Thu gọn (Collapse All)** toàn bộ cây hệ thống.
  - **Cấu trúc hàng (AffiliateTreeNode):** Đường guide line phân cấp dóng thẳng hàng, icon Thư mục/User, Badge cấp bậc (`F0: Vàng`, `F1: Primary`, `F2: Emerald`), Khối lượng giao dịch (Volume), Tỷ lệ hoa hồng (% Rebate) và số lượng trader trực thuộc.
  - **Tương tác chọn (Selection):** Khi click vào bất kỳ thành viên nào, hệ thống đồng bộ URL search param `node=<id>`, kích hoạt cập nhật bảng giao dịch và thông số hoa hồng ở cột bên phải.
- **Logic theo vai trò:**
  - **F0:** Hiển thị cây toàn vẹn `F0 -> F1 -> F2`. Click F1 để lọc dữ liệu F1; click F2 để chuyển sang bảng giao dịch F2.
  - **F1:** Ẩn node F0, chỉ hiển thị cây `F1 -> F2`. Click F2 để xem giao dịch F2.
  - **F2:** Thay cây bằng thẻ trạng thái liên kết (`ReferralCodeCard`).
- **Đối với tài khoản F0 / F1 (`TierParentView`):**
  - _Chưa chọn node con (Default):_ Hiển thị chỉ số Volume tổng, Lợi nhuận ròng, Thẻ cấu hình giao kèo (`CovenantConfigCard`) điều chỉnh tỷ lệ chia % hoa hồng cho các cấp bên dưới, và biểu đồ biến động theo các khung thời gian (Day/Week/Month/Year).
  - _Khi chọn một Node F1:_ Hiển thị chi tiết Volume/Lợi nhuận ròng của riêng F1 đó và bảng cấu hình tỷ lệ giao kèo riêng cho F1.
  - _Khi chọn một Node F2:_ Cột trái tự động chuyển sang **Bảng lịch sử giao dịch (`TransactionTable`)** của user F2 đó, hỗ trợ lọc theo Từ khóa và Khung thời gian (Ngày, Tháng, Quý, Năm).
- **Đối với tài khoản F2 (`TierChildrenView`):**
  - _Chưa liên kết / Chưa có mã:_ Hiển thị `ReferralCodeCard` yêu cầu nhập mã giới thiệu F1 để kích hoạt ghi nhận Volume.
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

### 4. THÔNG SỐ KỸ THUẬT VÀ KIẾN TRÚC CODEBASE (TECH STACK & ARCHITECTURE)

- **Core Framework:** Next.js 16.2.1 (App Router), React 19.2.4, TypeScript 5.7.2.
- **Kiến trúc Multi-Tenant White-Label (`src/tenants/<tenant_id>/`):**
  - Cấu trúc thư mục độc lập cho từng Tenant:
    ```
    src/tenants/
    ├── default/           # Tenant mặc định (Zentrix Standard)
    │   ├── config.ts      # Cấu hình thương hiệu, sàn, auth
    │   └── theme.css      # CSS Variables định nghĩa Palette màu
    ├── binance/           # Tenant đối tác Binance
    │   ├── config.ts
    │   └── theme.css
    ├── okx/               # Tenant đối tác OKX
    │   ├── config.ts
    │   └── theme.css
    └── [custom_tenant]/   # Thêm mới qua CLI tooling
    ```
  - **Cơ chế Resolution (`src/config/current-tenant.ts`):** Phân giải Tenant theo biến môi trường `NEXT_PUBLIC_APP_TENANT` hoặc `APP_TENANT`. Hỗ trợ hook `useCurrentTenant()` và server context.
  - **Tenant CLI Tools:** Bộ công cụ quản lý tự động hóa:
    - `bun run tenant:list`: Liệt kê tất cả các tenant đã được đăng ký và cấu hình trong hệ thống.
    - `bun run tenant:create <id>`: Tự động khởi tạo thư mục tenant mới kèm template `config.ts`, `theme.css` và thư mục assets.
    - `bun run tenant:validate`: Kiểm tra tính hợp lệ của toàn bộ schema cấu hình tenant (`TenantConfig`).
- **Tầng Auth Abstraction (`src/lib/auth/`):**
  - Chuẩn hóa thực thể người dùng `AuthUser` độc lập với nhà cung cấp xác thực (Provider-Agnostic).
  - Native Go Auth adapter qua cookie `httpOnly` (`zentrix_access_token`) và sẵn sàng mở rộng Keycloak SSO / Custom OAuth (`TenantAuthConfig`).
  - Hooks chuẩn hóa: `useAppUser()` và `useAppAuth()` cung cấp metadata người dùng, phân cấp `tier`, và mã giới thiệu `referralCode`.
- **Styling & Components:** Tailwind CSS v4 (`@import 'tailwindcss'`), `@tailwindcss/postcss`, shadcn/ui (Radix UI primitives), Tabler Icons (quy chuẩn nhập qua Icon Registry `@/components/icons`, không nhập trực tiếp từ `@tabler/icons-react`).
- **Charts & Visualization:** `recharts` (v2.15.4) cho biểu đồ phân tích và Affiliate Tree Directory cho quản lý cây phân cấp.
- **State Management & Routing:**
  - `@tanstack/react-query` v5 cho caching & data fetching client-side.
  - `nuqs` v2 cho quản lý URL search params (`exchange`, `node`).
  - `zustand` v5 cho real-time state (`useExchangeRealtimeStore`).
  - `@tanstack/react-form` + `zod` v4 cho form management & validation.
- **Proxy & i18n:**
  - Next.js 16 `src/proxy.ts` tích hợp bảo vệ route qua cookie `zentrix_access_token` và tự động thiết lập cookie ngôn ngữ `NEXT_LOCALE`.
  - `next-intl` v4 cho đa ngôn ngữ (Tiếng Việt `vi` mặc định, Tiếng Anh `en`).
- **Service Layer Architecture:**
  - Base Service `BaseService` (`src/lib/services/base.service.ts`) xử lý HTTP requests với cơ chế **Smart Mock Fallbacks** khi Backend API offline.
  - Feature Services: `authService`, `brokerService`, `overviewService`, `walletService`, `payoutService`.
  - API Gateway Proxy (`src/lib/gateway/generic-proxy.ts` & `src/app/api/`) hỗ trợ BFF pattern.
- **Monitoring:** `@sentry/nextjs` v10 cho giám sát lỗi production.

---

### 5. ĐIỂM SÁNG TRẢI NGHIỆM VÀ ĐỘT PHÁ KIẾN TRÚC (ARCHITECTURAL & UX HIGHLIGHTS)

1. **Kiến trúc Multi-Tenant White-Label linh hoạt:** Khả năng đóng gói và triển khai độc lập cho nhiều đối tác sàn khác nhau chỉ với 1 codebase duy nhất, tùy biến màu sắc thương hiệu và luồng sàn trực tiếp theo tenant build.
2. **Trải nghiệm Quản lý sàn trực tiếp (Direct Exchange Flow):** Tự động điều hướng và hiển thị trực tiếp dữ liệu đại lý của sàn theo Tenant hiện tại, loại bỏ hoàn toàn các bước trung gian chọn sàn hoặc liên kết sàn rườm rà.
3. **Hiệu ứng chuyển cảnh mượt mà (View Transitions API):** Chuyển đổi giữa các cấp dữ liệu và sơ đồ mà không làm giật lag hoặc tải lại trang.
4. **Cây đại lý tương tác nâng cao (Affiliate Tree Directory):** Cấu trúc thư mục phân cấp mở rộng linh hoạt, đường kẻ dóng thẳng hàng, tìm kiếm realtime theo tên/email, hiển thị tức thì volume và % hoa hồng của từng thành viên, tối ưu hiệu năng không giới hạn số lượng user.
5. **Đồng bộ hóa URL Parameter & Real-time State:** Trạng thái giao diện (node chọn) được lưu trên URL nhờ `nuqs`, giúp chia sẻ liên kết trực tiếp chính xác trạng thái màn hình.
6. **Hệ thống Mock Thông Minh (Smart Fallback Architecture):** Toàn bộ service layer tích hợp sẵn dữ liệu mẫu (mock data), cho phép frontend chạy hoàn chỉnh độc lập ngay cả khi API Backend chưa khởi chạy.
