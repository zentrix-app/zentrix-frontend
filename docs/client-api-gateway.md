Việc gọi từ **Client (Browser)** lên **API Gateway** trong dự án này được thực hiện qua **4 lớp xử lý (Layers)** rõ ràng:

---

### 📐 Sơ đồ tuần tự gọi API (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor UI as UI Component / Custom Hook
    participant S as Service Instance (e.g. BuildService)
    participant BS as BaseService (Axios Instance)
    participant GW as Next.js API Gateway (/api/[service]/[...path])
    participant MS as Backend Microservice

    UI->>S: Gọi phương thức Service<br/>e.g. buildService.installBuild("id_123")
    Note over S: Đã cấu hình baseURL = '/api/build'
    S->>BS: Gọi this.post('/api/v1/build-store/install', body)
    BS->>GW: Axios gửi HTTP POST đường dẫn tương đối:<br/>/api/build/api/v1/build-store/install
    Note over GW: Next.js khớp route /api/build/[...path]<br/>Gắn Clerk JWT + Backend API Key
    GW->>MS: Forward request tới Backend thật:<br/>https://backend-domain/api/v1/build-store/install
    MS-->>GW: Trả về Raw Response
    GW-->>BS: Trả về Response chuẩn { success: true, data: {...} }
    BS-->>S: Axios bóc tách response.data
    S-->>UI: Trả về dữ liệu kiểu BuildData
```

---

### 🧩 Chi tiết các bước thực hiện ở Client Side

#### 1. Lớp Service Cơ sở ([baseService.ts](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/service/baseService.ts))

Tất cả các dịch vụ gọi API phía Client (`BuildService`, `UserService`, `KnowledgeService`, `MCPService`...) đều kế thừa từ lớp cơ sở [`BaseService`](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/service/baseService.ts#L3):

- Khởi tạo instance `axios` với `withCredentials: true` (cho phép gửi kèm cookie session).
- Cài đặt **Response Interceptors** tập trung để phát hiện và ghi log các mã lỗi HTTP phổ biến (`401`, `403`, `422`, `500`).
- Cung cấp các hàm helper bọc sẵn: `this.get()`, `this.post()`, `this.put()`, `this.delete()`, `this.patch()`.

#### 2. Cấu hình Prefix Route cho từng Service ([src/service/](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/service))

Mỗi Service sẽ đăng ký một `baseURL` tương ứng với API Gateway Endpoint thích hợp trong `constructor`:

- **`BuildService`**: [`this.baseURL = '/api/build'` ](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/service/buildService.ts#L33)
- **`UserService`**: [`this.baseURL = '/api/user'` ](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/service/userService.ts#L20)
- **`KnowledgeService`**: `this.baseURL = '/api/knowledge'`
- **`ChatApiService`**: `this.baseURL = '/api/chat/api/v1'` ([chatApiService.ts](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/service/chatApiService.ts#L17))

#### 3. Ghép đường dẫn tương đối (Relative URL Resolution)

Khi UI gọi một hàm service (Ví dụ: `getBuildStoreDetail(id)` hay `installBuild(id)` trong [`buildService.ts`](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/service/buildService.ts#L344-L359)):

```typescript
async installBuild(original_build_id: string) {
  const res = await this.post<GenericResponse<{ build: BuildData }>>(
    `/api/v1/build-store/install`,
    { original_build_id },
  );
  return res?.data?.build as BuildData;
}
```

- Axios tại browser tự động ghép `baseURL` (`/api/build`) với relative path (`/api/v1/build-store/install`).
- Request gửi đi từ Browser thực chất là:
  `POST http://localhost:3000/api/build/api/v1/build-store/install`
- **Lợi ích**: Browser chỉ giao tiếp với chính domain của Next.js Frontend. Không bị lỗi CORS và không lộ URL Backend.

#### 4. Xử lý đặc biệt cho Real-time Streaming ([chatApiService.ts](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/service/chatApiService.ts#L327-L345))

Đối với tính năng AI Chat cần hiển thị từng chữ (Streaming response):

- Client sử dụng native `fetch` thay cho Axios để truyền header `Accept: text/event-stream`.
- Request được gửi tới `/api/chat/api/v1/query`.
- [`handleStreamResponse`](file:///home/verno/Desktop/Projects/work/hailstone-labs/agent-FE/src/service/chatApiService.ts#L178) đọc luồng dữ liệu liên tục qua `response.body.getReader()` và phát các sự kiện qua callback `onStreamData(data)` giúp UI cập nhật thời gian thực.
