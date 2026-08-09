Viewed MEMORY.md:1-5
Listed directory agent-FE
Searched for "route"
Listed directory api
Viewed proxy.ts:1-13
Searched for "middleware"
Listed directory user
Searched for "export"
Viewed route.ts:1-10
Viewed route.ts:1-248
Viewed genericProxy.ts:1-140
Viewed constants.ts:1-80
Viewed response.ts:1-24
Viewed next.config.ts:1-28

🤖 **Applying knowledge of `@[architecture]`...**

Kiến trúc API Gateway Proxy (BFF - Backend For Frontend) trong dự án này được thiết kế theo mô hình **Forward Proxy tập trung** dựa trên Next.js App Router Catch-all Routes (`[...path]`).

Mô hình này giúp ẩn toàn bộ thông tin backend microservices (Base URL, Secret API Keys), đồng thời xử lý tập trung vấn đề xác thực (Clerk JWT), định dạng response và streaming SSE (Server-Sent Events).

---

### 📐 Tổng quan sơ đồ luồng (Architecture Flow)

```mermaid
flowchart TD
    Client["Client (Frontend Browser)"] -- "Fetch /api/[service]/[...path]" --> RouteHandler["Next.js Route Handler\n(e.g., src/app/api/user/[...path]/route.ts)"]

    subgraph Gateway Layer
        RouteHandler --> GenericProxy["genericProxy.ts\n(createProxyHandler)"]
        GenericProxy --> Auth["Clerk auth()\n(Lấy JWT Token session_900s)"]
        GenericProxy --> Config["SERVICE_CONFIGS\n(Lấy Base URL & API Key)"]
    end

    subgraph Backend Microservices
        GenericProxy -- "Forward Request (Axios / Fetch)" --> TargetService["Target Microservice\n(User, Knowledge, Build, MCP...)"]
        ChatRoute["chat/[...path]/route.ts"] -- "Streaming (ReadableStream)" --> ChatService["Chat / AI Service (SSE)"]
    end

    TargetService -- "Raw Response" --> GenericProxy
    GenericProxy -- "Standardized JSON Response" --> Client
    ChatService -- "Event Stream (text/event-stream)" --> Client
```

---

### 🧩 Các thành phần cốt lõi của Gateway Setup

#### 1. Bộ xử lý Proxy tập trung ([genericProxy.ts](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/lib/gateway/genericProxy.ts))

Đây là trái tim của hệ thống Gateway, cung cấp 2 HOF (Higher-Order Functions):

- **`createProxyHandler(config)`**:
  1. Trích xuất **Clerk JWT Token** từ session thông qua `auth().getToken({ template: 'session_900s' })`.
  2. Ghép dynamic path segments (`pathSegments.join('/')`) và query parameters để tạo `targetUrl`.
  3. Gắn header xác thực: API Key của service (`X-API-Key` / `X-Agent-API-Key`) + `Authorization: Bearer <token>`.
  4. Parse request body (JSON, FormData, Text) cho các HTTP Method khác GET.
  5. Đóng gói response bằng `successResponse` hoặc `errorResponse`.
- **`createRouteHandlers(handler)`**: Tạo sẵn các hàm export `GET`, `POST`, `PUT`, `DELETE`, `PATCH`, `OPTIONS` chuẩn cho Next.js Route Handler.

#### 2. Service Config Registry ([constants.ts](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/lib/constants.ts#L44-L75))

Quản lý cấu hình kết nối tới các microservices phía sau thông qua biến môi trường:

- `MCP`: Trỏ tới `MCP_BASE_URL`, dùng header `X-Agent-API-Key`.
- `KNOWLEDGE`: Trỏ tới `KNOWLEDGE_BASE_URL`.
- `USER`: Trỏ tới `USER_BASE_URL`.
- `BUILD`: Trỏ tới `BASE_API_URL`.
- `NOTIFICATIONS`: Trỏ tới `NOTIFICATIONS_BASE_URL`.
- `TRIGGER_DATA`: Trỏ tới `TRIGGER_DATA_BASE_URL`.

#### 3. Các Route Handler khai báo tối giản ([src/app/api/](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/app/api))

Nhờ HOF `createProxyHandler` và `createRouteHandlers`, việc tạo endpoint cho một microservice mới chỉ tốn **3-4 dòng code**:

```typescript
// Ví dụ tại src/app/api/user/[...path]/route.ts
import { createProxyHandler, createRouteHandlers } from '@/lib/gateway/genericProxy';
import { SERVICE_CONFIGS } from '@/lib/constants';

const handler = createProxyHandler(SERVICE_CONFIGS.USER);
export const { GET, POST, PUT, DELETE, PATCH, OPTIONS } = createRouteHandlers(handler);
```

_(Áp dụng tương tự cho [`api/build`](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/app/api/build/%5B...path%5D/route.ts), [`api/knowledge`](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/app/api/knowledge/%5B...path%5D/route.ts), [`api/mcp`](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/app/api/mcp/%5B...path%5D/route.ts), [`api/notifications`](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/app/api/notifications/%5B...path%5D/route.ts), [`api/trigger-data`](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/app/api/trigger-data/%5B...path%5D/route.ts))._

#### 4. Custom Route xử lý Real-time Streaming Chat ([route.ts](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/app/api/chat/%5B...path%5D/route.ts))

Riêng API Chat được tách route handler riêng để hỗ trợ **Server-Sent Events (SSE)**:

- Phát hiện request streaming dựa vào header `Accept: text/event-stream` hoặc query param `stream=true`.
- Sử dụng native `fetch` kết hợp Web Streams API `ReadableStream` (`pump()`) để pipe dữ liệu stream trực tiếp từ AI Service về Client không qua trung gian buffering.

#### 5. Chuẩn hóa Response & Middleware xác thực

- **Response Wrappers ([response.ts](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/lib/gateway/response.ts))**:
  - `successResponse`: Trả về `{ success: true, ...data }`.
  - `errorResponse`: Trả về `{ success: false, error: { message, status, code } }`.
- **Global Auth Middleware ([proxy.ts](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/proxy.ts))**:
  - Sử dụng `@clerk/nextjs/server` `clerkMiddleware()` chạy trên toàn bộ `/api/*` để bảo vệ routes.

---

### 💡 Ưu điểm của kiến trúc này

1. **Security**: Client không trực tiếp tiếp xúc với microservice endpoints hoặc API keys nội bộ.
2. **Dry & Maintainable**: Tái sử dụng `genericProxy.ts` cho 90% service routes, giảm thiểu trùng lặp code.
3. **Flexibility**: Cho phép viết custom logic (như SSE streaming ở `chat`) khi cần thiết mà không phá vỡ cấu trúc chung.
