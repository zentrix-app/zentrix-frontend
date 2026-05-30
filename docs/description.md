# TÀI LIỆU MÔ TẢ YÊU CẦU HỆ THỐNG (SRS)

## ỨNG DỤNG QUẢN LÝ ĐẠI LÝ HỆ THỐNG SÀN (AFFILIATE DASHBOARD)

### 1. TỔNG QUAN HỆ THỐNG

* **Mục tiêu:** Xây dựng hệ thống web/app quản lý phân cấp đại lý đa tầng (F0, F1, F2), cho phép theo dõi khối lượng giao dịch (Volume), doanh thu, quản lý tỷ lệ chia sẻ lợi nhuận (giao kèo) và cấu hình dòng tiền rút về ví.
* **Nguyên tắc phân quyền:** Bảo mật tuyến trên, minh bạch tuyến dưới. Cấp dưới không biết cấp trên là ai; cấp trên chỉ nhìn thấy dữ liệu của các cấp thuộc nhánh mình quản lý.

---

### 2. KIẾN TRÚC PHÂN QUYỀN (ROLE & PERMISSION)

Hệ thống chia làm 3 phân cấp người dùng với quyền hạn hiển thị giảm dần:

* **F0 (Tổng Đại Lý):** Toàn quyền xem sơ đồ hệ thống từ F1 đến F2. Xem được tất cả báo cáo và giao dịch của tuyến dưới.
* **F1 (Đại Lý Cấp 1):** Chỉ xem được bản thân và các F2 do mình tuyển dụng. Hoàn toàn ẩn danh thông tin của F0.
* **F2 (User Cuối/Người giao dịch):** Chỉ xem được dữ liệu giao dịch của chính mình. Hoàn toàn ẩn danh thông tin của F1 và F0.

---

### 3. MÔ TẢ CHI TIẾT CÁC TRANG TRONG ỨNG DỤNG

#### PAGE 1: DASHBOARD (TỔNG QUAN TÀI CHÍNH)

Trang hiển thị tổng quan số liệu tài chính của tài khoản đang đăng nhập (áp dụng chung cho cả F0, F1, F2 nhưng dữ liệu hiển thị sẽ scoped theo quyền).

* **Biểu đồ cột (Bar Chart):**
* *Nội dung:* Thống kê biến động số liệu (Volume giao dịch hoặc Lợi nhuận) theo mốc thời gian (Ngày/Tuần/Tháng).
* *Tính năng:* Cho phép rê chuột (hover) để xem số liệu chi tiết từng cột.


* **Biểu đồ tròn (Pie Chart):**
* *Nội dung:* Thống kê tỷ lệ phân bổ dữ liệu.
* *Ví dụ:* Tỷ lệ đóng góp volume/lợi nhuận giữa các sàn khác nhau, hoặc tỷ lệ đóng góp của F1 vs F2 (đối với tài khoản F0).



---

#### PAGE 2: SÀN MANAGER (QUẢN LÝ CHI NHÁNH & SÀN)

Trang core của hệ thống. Giao diện được chia thành 2 giai đoạn:

* **Trạng thái ban đầu:** Hiển thị danh sách các sàn giao dịch dưới dạng thẻ (Sàn Item) mà user đó đang tham gia.
* **Trạng thái kích hoạt:** Khi người dùng click vào một Sàn Item cụ thể $\rightarrow$ Giao diện chia làm **2 Cột (Cột Trái & Cột Phải)** với logic hiển thị động theo cấp bậc:

##### Luồng xử lý chi tiết (Flows):

##### 1. Đối với tài khoản F0 (Tổng Đại Lý)

* **Cột Phải (Sơ đồ trực quan - Sử dụng React Flow):**
* Mặc định hiển thị sơ đồ dạng cây kết nối từ node `F0 -> các node F1`.
* Khi click vào một node `F1`: Sơ đồ mở rộng (hoặc chuyển đổi) hiển thị nhánh từ `F1 -> các node F2` trực thuộc F1 đó.


* **Cột Trái (Thông tin & Báo cáo):**
* *Mặc định:* Hiển thị chi tiết Volume tổng, Lợi nhuận thực của F0 và danh sách/thông tin tỷ lệ giao kèo (tỷ lệ chia % hoa hồng) với các F1.
* *Khi click vào một node F1 ở cột phải:* Cột trái tự động cập nhật, hiển thị chi tiết Volume và Lợi nhuận thực của riêng F1 được chọn.
* *Khi click sâu tiếp vào một node F2 ở cột phải:* Cột trái chuyển thành **Bảng chi tiết transaction (Lịch sử giao dịch)** của user F2 đó, hỗ trợ bộ lọc/thống kê theo: **Ngày, Tháng, Quý, Năm**.



##### 2. Đối với tài khoản F1 (Đại lý cấp 1)

* **Cột Phải (Sơ đồ trực quan):**
* Chỉ hiển thị sơ đồ từ `F1 -> các node F2` dưới quyền. **Tuyệt đối ẩn node F0**.


* **Cột Trái (Thông tin & Báo cáo):**
* *Mặc định:* Hiển thị Volume, Lợi nhuận thực của F1 và thông tin tỷ lệ giao kèo của F1 với các F2.
* *Khi click vào một node F2 ở cột phải:* Cột trái chuyển thành **Bảng chi tiết transaction** của user F2 đó, hỗ trợ bộ lọc theo: **Ngày, Tháng, Quý, Năm**.



##### 3. Đối với tài khoản F2 (User cuối)

* **Cột Phải:** Ẩn sơ đồ React Flow (hoặc chuyển thành không gian trống/hình ảnh minh họa) vì F2 không có tuyến dưới và không được quyền thấy F1.
* **Cột Trái (Giao diện toàn màn hình):**
    * **Luồng Liên kết Đại lý (Yêu cầu bắt buộc ban đầu):** 
        * F2 khi chưa liên kết đại lý sẽ hiển thị màn hình yêu cầu nhập **Mã giới thiệu (Referral Code)** của F1.
        * Sau khi nhập mã giới thiệu hợp lệ, F2 được xếp vào sơ đồ tuyến dưới trực thuộc F1 tương ứng. Volume giao dịch của F2 lúc này mới bắt đầu được ghi nhận vào hệ thống để tính hoa hồng cho các tuyến trên (F1, F0).
        * Giao diện xem đầy đủ sẽ được mở khóa hoàn toàn sau khi liên kết thành công.
    * **Luồng sau khi đã liên kết thành công:**
        * Hiển thị chi tiết Volume tổng và Lợi nhuận thực của chính mình.
        * Hiển thị **Bảng chi tiết transaction** của bản thân, có bộ lọc thống kê theo: **Ngày, Tháng, Quý, Năm**.



---

#### PAGE 3: SETTING (CẤU HÌNH TÀI KHOẢN)

Nơi quản lý thông tin bảo mật và dòng tiền rút ra của tài khoản.

* **Cấu hình Địa chỉ ví nhận & Luồng xác thực OTP (Đồng bộ với Zentrix Backend):**
    * Người dùng nhập địa chỉ ví điện tử/Crypto (EVM Wallet) dùng để nhận tiền hoa hồng/lợi nhuận.
    * Nhấp nút **Lưu/Cập nhật** $\rightarrow$ Hệ thống kích hoạt API `requestWalletLink` để tự động sinh mã xác thực OTP gồm 6 chữ số và gửi qua Email đã đăng ký của người dùng.
    * Giao diện hiển thị pop-up nhập mã OTP.
    * Khi người dùng nhập mã OTP và nhấp **Xác thực** $\rightarrow$ Kích hoạt API `confirmWalletLink` kiểm tra tính chính xác và thời hạn hiệu lực của OTP (15 phút). Nếu hợp lệ, hệ thống sẽ lưu ví nhận (trạng thái `active`) vào tài khoản của người dùng.

* **Quản lý dòng tiền rút:**
    * Hiển thị **Tổng số tiền có thể rút** (Số dư khả dụng - Available Balance).
    * Form nhập số tiền muốn rút và nút "Gửi yêu cầu rút tiền" (Trigger cổng thanh toán hoặc gửi yêu cầu về Admin).



---

### 4. YÊU CẦU KỸ THUẬT (SUGGESTED TECH STACK)

* **Frontend:** React.js hoặc Next.js (sử dụng Next.js App Router để tối ưu hóa quản lý state và routing).
* **Thư viện Sơ đồ:** `React Flow` (bắt buộc cho Cột Phải ở Page Sàn Manager để dựng các Node và Edge mượt mà).
* **Thư viện Biểu đồ:** `Recharts` (được khuyên dùng vì khả năng tương thích tốt với CSS Grid và Tailwind CSS để thiết kế responsive).
* **Bảo mật & Xác thực:** Clerk Auth (phân quyền client-side qua `publicMetadata.tier` thành các cấp F0, F1, F2), JWT Session cho backend, hệ thống OTP Mail qua Nodemailer/SendGrid cho việc cấu hình ví.



---

### 5. ĐỀ XUẤT CẢI TIẾN TRẢI NGHIỆM & KIẾN TRÚC (WOW FACTORS)

Nhằm nâng cao trải nghiệm người dùng đạt chuẩn cao cấp (Premium UI/UX), hệ thống sẽ tích hợp các giải pháp sau:

#### A. Kiến trúc State & Chuyển đổi Giao diện Mượt mà
*   **Shared Context & State Selector:** Đồng bộ hóa dữ liệu lập tức giữa Cột Trái và Cột Phải ở Page Sàn Manager. Khi nhấp vào bất kỳ Node nào trên React Flow, Cột Trái sẽ hiển thị chi tiết dữ liệu tương ứng mà không bị giật lag hoặc tải lại trang.
*   **View Transitions API:** Khi thay đổi chế độ hiển thị ở Cột Trái (từ báo cáo tổng hợp sang danh sách giao dịch chi tiết), giao diện sẽ biến đổi mượt mà bằng hiệu ứng chuyển cảnh tự nhiên của trình duyệt.
*   **Tự động Sắp xếp Sơ đồ (Auto-layout):** Tích hợp thư viện `@reactflow/dagre` để tính toán tự động khoảng cách và vị trí các Node dưới dạng cây phân cấp cân đối, ngay cả khi F0/F1 có số lượng tuyến dưới cực lớn.

#### B. Ngôn ngữ Thiết kế Premium & Micro-animations
*   **Hệ màu Harmonious HSL:** Sử dụng tông màu tối sang trọng (Dark Slate/Zinc) kết hợp với các dải màu điểm nhấn phát sáng **Neon Teal/Cyan** (đại diện cho dòng tiền, ví Web3) và **Neon Indigo** (đại diện cho liên kết mạng lưới đại lý).
*   **Kính mờ (Glassmorphism):** Áp dụng hiệu ứng mờ hậu cảnh (`backdrop-blur-md`) kết hợp viền mờ phản quang (`border-white/10`) trên các Sàn Item, bảng dữ liệu và thẻ báo cáo để tạo chiều sâu cho giao diện.
*   **Đường nối Động (Animated Edges):** Các đường liên kết giữa các Node đại lý trong React Flow sẽ có chấm sáng chạy dọc mượt mà (`animated: true`). Tốc độ và tần suất của dòng sáng có thể tương thích với khối lượng Volume giao dịch thực tế của nhánh đại lý đó để biểu thị trực quan độ sôi động của dòng tiền.
*   **Tooltip xem nhanh (Hover Tooltip):** Hỗ trợ rê chuột vào các Node đại lý trên sơ đồ để hiển thị nhanh (Quick View) thông tin Volume và hoa hồng tạm tính của tuần hiện tại mà không làm mất trạng thái đang tương tác của màn hình chính.