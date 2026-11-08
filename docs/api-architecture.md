# KIẾN TRÚC API GATEWAY & CLIENT SERVICE LAYER

## Zentrix Frontend Backend-For-Frontend (BFF) & Client Service Architecture

Tài liệu này mô tả toàn diện kiến trúc kết nối và xử lý dữ liệu 2 tầng (Two-Tier Architecture) trong dự án **Zentrix Frontend**:

1. **Server API Gateway (BFF Proxy Layer):** Forward Proxy tập trung tại Next.js App Router API Routes (`/api/*`), đảm bảo bảo mật upstream microservices, chuẩn hóa response và hỗ trợ Server-Sent Events (SSE).
2. **Client Service Layer:** Lớp giao tiếp Typed Service phía trình duyệt kế thừa `BaseService`, tích hợp quản lý AbortSignal, serialization query params, error interceptors và cơ chế **Smart Mock Fallbacks** giúp ứng dụng hoạt động ổn định trong mọi điều kiện môi trường.

---

## 1. TỔNG QUAN KIẾN TRÚC (ARCHITECTURE OVERVIEW)

```mermaid
flowchart TD
    subgraph ClientBrowser["Client (Browser Application)"]
        UI["UI Component / Page / Hook\n(React 19 / TanStack Query)"]
        FS["Feature Services\n(authService, brokerService, overviewService)"]
        BS["BaseService (Native fetch wrapper)\n(AbortSignal, Interceptors, Response Unwrapper)"]
        Mock["Smart Mock Fallback\n(Local constants & fixtures)"]

        UI --> FS
        FS --> BS
        FS -. "On Network/Upstream Error" .-> Mock
    end

    subgraph BFFGateway["Next.js API Gateway Layer (BFF Proxy)"]
        Route["Next.js Route Handlers\nsrc/app/api/[...path]/route.ts\nsrc/app/api/auth/[...path]/route.ts\nsrc/app/api/broker/[...path]/route.ts\nsrc/app/api/wallet/[...path]/route.ts\nsrc/app/api/payout/[...path]/route.ts\nsrc/app/api/notifications/[...path]/route.ts"]
        StreamRoute["Stream Route Handler\nsrc/app/api/stream/[...path]/route.ts"]
        ProxyEngine["generic-proxy.ts\n(createProxyHandler)"]
        Registry["constants.ts\n(SERVICE_CONFIGS)"]
        RespHelper["response.ts\n(successResponse / errorResponse)"]

        BS -- "HTTP Request (/api/*)" --> Route
        BS -- "EventStream (/api/stream/*)" --> StreamRoute
        Route --> ProxyEngine
        ProxyEngine --> Registry
        ProxyEngine --> RespHelper
    end

    subgraph UpstreamMicroservices["Upstream Backend Microservices"]
        AuthMS["Auth & User Service\n(AUTH_SERVICE_URL / :8081)"]
        WalletMS["Wallet & Payout-Wallet Service\n(WALLET_SERVICE_URL / :8082)"]
        BrokerMS["Broker & Statement Service\n(BROKER_SERVICE_URL / :8083)"]
        PayoutMS["EVM On-Chain Payout Service\n(PAYOUT_SERVICE_URL / :8084)"]
        NotifyMS["Notifications Service\n(NOTIFICATIONS_SERVICE_URL / :8085)"]
        StreamMS["Real-time Event Stream (SSE)\n(STREAM_SERVICE_URL)"]

    ProxyEngine -- "Forward with JWT & API Key" --> AuthMS
    ProxyEngine -- "Forward with JWT & API Key" --> WalletMS
    ProxyEngine -- "Forward with JWT & API Key" --> BrokerMS
    ProxyEngine -- "Forward with JWT & API Key" --> PayoutMS
    ProxyEngine -- "Forward with JWT & API Key" --> NotifyMS
    StreamRoute -- "Direct Pipe Stream (No Buffering)" --> StreamMS
```

### Lợi ích cốt lõi của mô hình

- **Bảo mật tuyệt đối (Security & Masking):** Toàn bộ địa chỉ thực (URLs) của các microservices và các secret API keys (`X-*-API-Key`) được lưu ở biến môi trường server, không bao giờ lộ ra phía client.
- **Tránh lỗi CORS (Single Origin):** Client chỉ gửi request tới cùng domain (`/api/*`), Next.js Server đóng vai trò forward request tới các upstream domain.
- **Chuẩn hóa phản hồi (Standardized Response Envelope):** Mọi response được bọc trong định dạng thống nhất `ApiResponse<T>` (`{ success: true, data }` hoặc `{ success: false, error: { message, status, code } }`).
- **Khả năng tự phục hồi (Resilience & Smart Mocking):** Khi backend chưa triển khai hoặc gặp sự cố, Client Feature Services kích hoạt Smart Mock Fallback trả về dữ liệu mẫu có cấu trúc chuẩn, giữ cho UI hoạt động mượt mà.

---

## 2. SERVER API GATEWAY LAYER (BFF PROXY)

Tầng Gateway được đặt tại `src/lib/gateway/` và được ánh xạ vào Next.js App Router qua các route catch-all `src/app/api/[...path]/route.ts`.

### 2.1. Cấu trúc thư mục Gateway

```
src/
├── lib/
│   └── gateway/
│       ├── constants.ts       # Registry cấu hình các Microservices (SERVICE_CONFIGS)
│       ├── generic-proxy.ts   # Proxy handler engine và Next.js route wrapper
│       └── response.ts        # Helper đóng gói response chuẩn (successResponse, errorResponse)
└── app/
    └── api/
        ├── [...path]/route.ts              # Default fallback proxy route
        ├── auth/[...path]/route.ts         # Auth & User microservice route
        ├── broker/[...path]/route.ts       # Broker & Exchange microservice route
        ├── analytics/[...path]/route.ts    # Analytics & Reporting microservice route
        ├── affiliate/[...path]/route.ts    # Affiliate Network microservice route
        ├── notifications/[...path]/route.ts# Notifications & Alerts route
        └── stream/[...path]/route.ts       # Real-time SSE streaming route
```

---

### 2.2. Service Config Registry (`src/lib/gateway/constants.ts`)

Quản lý danh sách microservices, ánh xạ URL đích, tiền tố đường dẫn và cấu hình API Key tương ứng:

```typescript
export interface ServiceConfig {
  name: string;
  baseUrl: string;
  prefix?: string;
  apiKeyHeader?: string;
  apiKey?: string;
}

const DEFAULT_BACKEND_URL = process.env.BACKEND_API_URL ?? 'http://localhost:3001';

export const SERVICE_CONFIGS: Record<string, ServiceConfig> = {
  DEFAULT: {
    name: 'Default Fallback Service',
    baseUrl: DEFAULT_BACKEND_URL,
    prefix: '/api/v1'
  },
  AUTH: {
    name: 'Auth & User Service',
    baseUrl: process.env.AUTH_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/auth',
    apiKeyHeader: 'X-Auth-API-Key',
    apiKey: process.env.AUTH_SERVICE_API_KEY
  },
  AFFILIATE: {
    name: 'Affiliate Network Service',
    baseUrl: process.env.AFFILIATE_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/affiliate',
    apiKeyHeader: 'X-Affiliate-API-Key',
    apiKey: process.env.AFFILIATE_SERVICE_API_KEY
  },
  ANALYTICS: {
    name: 'Analytics & Reporting Service',
    baseUrl: process.env.ANALYTICS_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/analytics',
    apiKeyHeader: 'X-Analytics-API-Key',
    apiKey: process.env.ANALYTICS_SERVICE_API_KEY
  },
  BROKER: {
    name: 'Broker & Exchange Management Service',
    baseUrl: process.env.BROKER_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/broker',
    apiKeyHeader: 'X-Broker-API-Key',
    apiKey: process.env.BROKER_SERVICE_API_KEY
  },
  NOTIFICATIONS: {
    name: 'Notifications & Alerts Service',
    baseUrl: process.env.NOTIFICATIONS_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/notifications',
    apiKeyHeader: 'X-Notifications-API-Key',
    apiKey: process.env.NOTIFICATIONS_SERVICE_API_KEY
  },
  STREAM: {
    name: 'Real-time Event Stream Service',
    baseUrl: process.env.STREAM_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/stream',
    apiKeyHeader: 'X-Stream-API-Key',
    apiKey: process.env.STREAM_SERVICE_API_KEY
  }
};
```

---

### 2.3. Bộ xử lý Generic Proxy (`src/lib/gateway/generic-proxy.ts`)

Được thiết kế dưới dạng Higher-Order Functions (HOF):

1. **`createProxyHandler(config)`**: Xây dựng hàm xử lý ủy quyền cho một microservice cụ thể:
   - Ghép nối URL đích: `config.baseUrl + config.prefix + path + searchParams`.
   - Forward các header quan trọng: `content-type`, `x-broker-slug`, `x-signature`, `x-timestamp`.
   - Trích xuất Auth Token: Lấy token từ cookie `zentrix_access_token` hoặc header `Authorization: Bearer <token>`, gắn vào header gửi lên upstream.
   - Gắn Secret Service API Key: Tự động tiêm header bảo mật nội bộ (`config.apiKeyHeader`).
   - Xử lý payload body và hỗ trợ `duplex: 'half'` cho HTTP methods (`POST`, `PUT`, `PATCH`, `DELETE`).
   - Chuẩn hóa response trả về client.
2. **`createRouteHandlers(handler)`**: Tạo sẵn các exports HTTP method (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`) cho Next.js App Router.

```typescript
// Trích đoạn src/lib/gateway/generic-proxy.ts
export function createProxyHandler(config: ServiceConfig): ProxyRouteHandler {
  return async function proxyHandler(
    req: NextRequest,
    context: ProxyRouteContext
  ): Promise<NextResponse> {
    if (!config.baseUrl) {
      return errorResponse(`Service ${config.name} is not configured`, 503, 'SERVICE_UNAVAILABLE');
    }

    const { path } = await context.params;
    const pathStr = path ? path.join('/') : '';
    const searchParams = req.nextUrl.searchParams.toString();

    // Construct upstream backend target URL
    const prefix = config.prefix ? config.prefix : '';
    const targetUrl = `${config.baseUrl}${prefix}${pathStr ? `/${pathStr}` : ''}${
      searchParams ? `?${searchParams}` : ''
    }`;

    // Build forwarded headers
    const headers = new Headers();
    for (const key of FORWARDED_HEADERS) {
      const value = req.headers.get(key);
      if (value) headers.set(key, value);
    }

    // Inject Auth JWT
    const accessToken =
      req.cookies.get('zentrix_access_token')?.value ||
      req.headers.get('authorization')?.replace('Bearer ', '');

    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }

    // Inject Service API Key
    if (config.apiKeyHeader && config.apiKey) {
      headers.set(config.apiKeyHeader, config.apiKey);
    }

    // Handle body & forward request
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    let body: BodyInit | undefined;
    if (hasBody) {
      try {
        const text = await req.text();
        if (text) body = text;
      } catch {
        // Fallback
      }
    }

    try {
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers,
        body,
        ...(hasBody && ({ duplex: 'half' } as RequestInit))
      });

      const contentType = upstream.headers.get('content-type') ?? '';

      // Non-JSON responses pass through
      if (!contentType.includes('application/json')) {
        const text = await upstream.text();
        return new NextResponse(text, {
          status: upstream.status,
          headers: { 'Content-Type': contentType || 'text/plain' }
        });
      }

      const json = await upstream.json().catch(() => null);

      if (!upstream.ok) {
        const message =
          json?.message || json?.error || `Upstream service returned status ${upstream.status}`;
        return errorResponse(message, upstream.status, json?.code);
      }

      if (json && typeof json === 'object' && 'success' in json) {
        return NextResponse.json(json, { status: upstream.status });
      }

      return successResponse(json, upstream.status);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gateway Proxy connection error';
      return errorResponse(message, 502, 'BAD_GATEWAY');
    }
  };
}
```

---

### 2.4. Định dạng Response chuẩn hóa (`src/lib/gateway/response.ts`)

Mọi response từ Gateway tuân thủ cấu trúc TypeScript:

```typescript
export interface ApiResponseSuccess<T = unknown> {
  success: true;
  data: T;
}

export interface ApiResponseError {
  success: false;
  error: {
    message: string;
    status: number;
    code?: string;
  };
}

export type ApiResponse<T = unknown> = ApiResponseSuccess<T> | ApiResponseError;

export function successResponse<T>(
  data: T,
  status = 200,
  headers?: HeadersInit
): NextResponse<ApiResponseSuccess<T>> {
  return NextResponse.json({ success: true, data }, { status, headers });
}

export function errorResponse(
  message: string,
  status = 500,
  code?: string,
  headers?: HeadersInit
): NextResponse<ApiResponseError> {
  return NextResponse.json(
    { success: false, error: { message, status, code } },
    { status, headers }
  );
}
```

---

### 2.5. Khai báo Route Handler tối giản

Nhờ vào kiến trúc HOF, việc tạo một Route Handler cho microservice chỉ mất đúng 4 dòng code:

```typescript
// src/app/api/broker/[...path]/route.ts
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { createProxyHandler, createRouteHandlers } from '@/lib/gateway/generic-proxy';

const handler = createProxyHandler(SERVICE_CONFIGS.BROKER);
export const { GET, POST, PUT, PATCH, DELETE, OPTIONS } = createRouteHandlers(handler);
```

---

### 2.6. Real-time Event Streaming Gateway (`src/app/api/stream/[...path]/route.ts`)

Đối với các luồng sự kiện thời gian thực (SSE - Server-Sent Events), Gateway sử dụng Web Streams API `ReadableStream` với cơ chế Direct Piping, không qua bộ nhớ đệm (zero buffering):

```typescript
// Trích đoạn src/app/api/stream/[...path]/route.ts
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  // ... resolve targetUrl & attach Authorization/API-Key headers ...
  headers.set('Accept', 'text/event-stream');

  const upstream = await fetch(targetUrl, { method: 'GET', headers });
  if (!upstream.ok || !upstream.body) {
    return errorResponse(
      `Stream connection failed with status ${upstream.status}`,
      upstream.status
    );
  }

  // Pipe upstream stream directly to client using Web Streams API
  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body!.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          controller.enqueue(value);
        }
      } catch (err) {
        controller.error(err);
      } finally {
        controller.close();
      }
    }
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive'
    }
  });
}
```

---

## 3. CLIENT SERVICE LAYER (`src/lib/services/`)

Tầng Client Service cung cấp các đối tượng service có kiểu dữ liệu chặt chẽ (Type-Safe), quản lý việc gọi API từ trình duyệt lên Next.js API Gateway.

```
src/lib/services/
├── base.service.ts      # BaseService, ApiError, query builder, request interceptors
├── auth.service.ts      # AuthService: Clerk token exchange, user profile, wallet linking
├── broker.service.ts    # BrokerService: Exchanges, Referral Tree, Metrics, Rebates
├── overview.service.ts  # OverviewService: Composited service for Dashboard Overview
└── index.ts             # Barrel export cho toàn bộ services và types
```

---

### 3.1. Lớp BaseService cơ sở (`src/lib/services/base.service.ts`)

`BaseService` gói gọn native `fetch` của trình duyệt với nhiều tính năng nâng cao:

```mermaid
flowchart LR
    Call["Service Method\nthis.get('/users/tree', { brokerSlug })"] --> BuildUrl["buildUrl()\n(Serialize Query Params)"]
    BuildUrl --> FetchReq["fetch(url, options)\n(Signal, Headers, Body)"]
    FetchReq --> HandleResp["handleResponse()\n(Parse JSON & Status Check)"]
    HandleResp -->|HTTP 401| Intercept401["interceptors.onUnauthorized()"]
    HandleResp -->|HTTP 403| Intercept403["interceptors.onForbidden()"]
    HandleResp -->|Error| ThrowApi["throw new ApiError(error)"]
    HandleResp -->|Success { success: true, data }| UnwrapData["Return data as T"]
```

#### Các tính năng chính của `BaseService`:

1. **Quản lý tiền tố `baseURL`:** Chuẩn hóa prefix route (ví dụ `/api/auth`, `/api/broker`).
2. **Helper `buildUrl()`:** Tự động serialize object params thành query string (loại bỏ `null`/`undefined`).
3. **Quản lý `AbortSignal`:** Cho phép truyền `signal` để tự động hủy request khi component unmount hoặc user thao tác nhanh.
4. **Status Code Interceptors:** Tự động bắt mã lỗi `401` (`onUnauthorized`), `403` (`onForbidden`), và `onError`.
5. **Bóc tách Envelope tự động (`handleResponse`):** Tự động unwrap cấu trúc `{ success: true, data: T }` và trả về trực tiếp kiểu dữ liệu `T`.
6. **Chuẩn hóa lỗi `ApiError`:** Ném class `ApiError` với đầy đủ `statusCode`, `message`, `error`.

```typescript
// Trích đoạn src/lib/services/base.service.ts
export class BaseService {
  protected readonly baseURL: string;
  protected interceptors?: ServiceInterceptors;

  constructor(baseURL: string = '/api', interceptors?: ServiceInterceptors) {
    const cleanUrl = baseURL.startsWith('/') ? baseURL : `/${baseURL}`;
    this.baseURL = cleanUrl.endsWith('/') ? cleanUrl.slice(0, -1) : cleanUrl;
    this.interceptors = interceptors;
  }

  protected async handleResponse<T>(res: Response): Promise<T> {
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.success === false) {
      const errorObj = json.error;
      const message =
        typeof errorObj === 'object'
          ? errorObj.message
          : (json.message ?? `Request failed with status ${res.status}`);
      const statusCode =
        typeof errorObj === 'object' ? errorObj.status : (json.statusCode ?? res.status);

      const apiError = new ApiError({ message, statusCode, error: errorObj });

      if (statusCode === 401) this.interceptors?.onUnauthorized?.();
      else if (statusCode === 403) this.interceptors?.onForbidden?.();
      this.interceptors?.onError?.(apiError);

      throw apiError;
    }

    if (json && typeof json === 'object' && json.success === true && 'data' in json) {
      return json.data as T;
    }
    return json as T;
  }

  public async get<T>(
    endpoint: string,
    paramsOrOptions?: Record<string, unknown> | RequestOptions,
    options?: RequestOptions
  ): Promise<T> {
    /* ... */
  }
  public async post<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> {
    /* ... */
  }
  public async put<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> {
    /* ... */
  }
  public async patch<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> {
    /* ... */
  }
  public async delete<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    /* ... */
  }
}
```

---

### 3.2. Cơ chế Smart Mock Fallback (Resilience First)

Để đảm bảo quy trình phát triển và kiểm thử giao diện không bị gián đoạn khi backend microservices đang phát triển hoặc offline, các Feature Services áp dụng mô hình **Smart Mock Fallback**:

```typescript
async getFeatureData(id: string): Promise<FeatureData> {
  try {
    // 1. Thử gọi API qua Gateway
    return await this.get<FeatureData>(`/features/${id}`);
  } catch (err) {
    // 2. Tự động fallback về Mock Data có cấu trúc chuẩn
    return MOCK_FEATURE_DATA;
  }
}
```

---

### 3.3. Chi tiết các Feature Services

#### 1. `AuthService` (`src/lib/services/auth.service.ts`)

Quản lý xác thực người dùng, tích hợp Clerk session token exchange, lấy thông tin hồ sơ người dùng và quy trình liên kết ví EVM với OTP:

- **Endpoint prefix:** `/api/auth`
- **Các phương thức:**
  - `loginWithClerkToken(clerkToken)`: Trao đổi session token của Clerk để lấy JWT backend (`accessToken`, `refreshToken`, `AuthUserProfile`).
  - `getMe()`: Lấy thông tin user hiện tại (`userId`, `email`, `walletAddress`, `walletStatus`, `tier`).
  - `requestWalletLink(walletAddress)`: Yêu cầu gửi mã OTP xác thực liên kết ví EVM.
  - `confirmWalletLink(walletAddress, code)`: Xác nhận mã OTP để kích hoạt ví nhận hoa hồng.

```typescript
export class AuthService extends BaseService {
  constructor() {
    super('/api/auth');
  }

  async loginWithClerkToken(clerkToken: string): Promise<LoginResponse> {
    try {
      return await this.post<LoginResponse>('/login', { clerkToken });
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        return {
          accessToken: 'mock_jwt_access_token_zentrix_900s',
          refreshToken: 'mock_jwt_refresh_token_zentrix',
          user: {
            userId: 'user-001-f0',
            email: 'master_f0@zentrix.io',
            walletAddress: '0x71C...3902',
            walletStatus: 'active',
            tier: 'f0'
          }
        };
      }
      throw err;
    }
  }

  async getMe(): Promise<AuthUserProfile> {
    try {
      return await this.get<AuthUserProfile>('/me');
    } catch {
      return {
        userId: 'user-001-f0',
        email: 'master_f0@zentrix.io',
        walletAddress: '0x71C...3902',
        walletStatus: 'active',
        tier: 'f0'
      };
    }
  }
  // ...
}

export const authService = new AuthService();
```

---

#### 2. `BrokerService` (`src/lib/services/broker.service.ts`)

Phục vụ tính năng quản lý sàn giao dịch, sơ đồ phân cấp đại lý đa tầng (F0/F1/F2), thống kê số liệu và lịch sử giao dịch hoàn tiền (rebates):

- **Endpoint prefix:** `/api/broker`
- **Các phương thức:**
  - `getBrokers()`: Lấy danh sách các sàn giao dịch (Exness, HFM, Vantage, Binance, OKX...) và trạng thái liên kết.
  - `getTree(brokerSlug, parentId?)`: Lấy cấu trúc cây đại lý (Nodes & Edges), hỗ trợ lazy loading các nhánh con thông qua `parentId`.
  - `getMetrics(brokerSlug, nodeId?, period)`: Lấy dữ liệu thống kê Volume, Lợi nhuận và biểu đồ theo chu kỳ (`day`, `week`, `month`, `quarter`, `year`).
  - `getTransactions(brokerSlug, nodeId?, period, search?, page?, limit?)`: Lấy danh sách giao dịch hoàn phí với bộ lọc tìm kiếm và phân trang.

```typescript
export class BrokerService extends BaseService {
  constructor() {
    super('/api/broker');
  }

  async getBrokers(): Promise<BrokersResponse> {
    try {
      const brokers = await this.get<BrokerSummary[]>('/brokers');
      const exchangesCards = EXCHANGES_CARDS.map((card) => {
        const matched = brokers.find((b) => b.slug.toLowerCase() === card.id.toLowerCase());
        return {
          ...card,
          status: matched ? (matched.isActive ? 'active' : 'none') : 'none'
        };
      });
      return { brokers, exchangesCards };
    } catch {
      return { brokers: MOCK_BROKERS, exchangesCards: EXCHANGES_CARDS };
    }
  }

  async getTree(brokerSlug: string | null, parentId?: string): Promise<TreeResponse> {
    try {
      const params = new URLSearchParams();
      if (brokerSlug) params.set('brokerSlug', brokerSlug);
      if (parentId) params.set('parentId', parentId);

      const raw = await this.get<{ nodes: UserTreeNode[]; edges: UserTreeEdge[] }>(
        `/users/tree?${params.toString()}`
      );
      // Transform nodes/edges to TreeResponse
      return transformTreeData(raw);
    } catch {
      if (parentId) {
        const subNodes = F0_TREE.nodes.filter((n) => n.parentId === parentId);
        const subEdges = F0_TREE.edges.filter((e) => e.source === parentId);
        return { nodes: subNodes, edges: subEdges } as unknown as TreeResponse;
      }
      return F0_TREE as unknown as TreeResponse;
    }
  }
}

export const brokerService = new BrokerService();
```

---

#### 3. `OverviewService` (`src/lib/services/overview.service.ts`)

Tổng hợp dữ liệu cho trang Dashboard Overview thông qua kỹ thuật **Service Composition** (kết hợp cả `/api/auth` và `/api/analytics`):

- **Thành phần:** `private readonly authService: BaseService` và `private readonly analyticsService: BaseService`
- **Các phương thức:**
  - `getUserProfile()`: Lấy hồ sơ người dùng kèm tỷ lệ hoa hồng (`rebateRate`) và tuyến cha (`parentUserId`).
  - `getPendingBalance(wallet)`: Lấy số dư hoa hồng đang chờ thanh toán qua `/api/analytics/balances/pending`.
  - `connectBrokerUid(exchangeUid, brokerSlug)`: Liên kết UID tài khoản sàn (MT4/MT5/Exchange UID) vào hệ thống.
  - `updateChildRebateRate(targetUserId, newRate, reason?)`: Thiết lập tỷ lệ hoa hồng phân bổ cho đại lý tuyến dưới (F0 cấu hình cho F1, F1 cấu hình cho F2).

```typescript
export class OverviewService {
  private readonly authService: BaseService;
  private readonly analyticsService: BaseService;

  constructor() {
    this.authService = new BaseService('/api/auth');
    this.analyticsService = new BaseService('/api/analytics');
  }

  async getUserProfile(): Promise<UserProfile> {
    try {
      return await this.authService.get<UserProfile>('/me');
    } catch {
      return {
        userId: 'user-001-f0',
        email: 'master_f0@zentrix.io',
        tier: 'f0',
        rebateRate: 0.45,
        walletAddress: '0x71C...3902',
        walletStatus: 'active',
        parentUserId: null
      };
    }
  }

  async getPendingBalance(wallet: string): Promise<PendingBalance> {
    try {
      return await this.analyticsService.get<PendingBalance>(`/balances/pending?wallet=${wallet}`);
    } catch {
      return {
        walletAddress: wallet || '0x71C...3902',
        pendingAmount: '12450.50',
        currency: 'USD',
        brokerSlug: 'exness'
      };
    }
  }

  async connectBrokerUid(exchangeUid: string, brokerSlug: string): Promise<ConnectBrokerUidResult> {
    try {
      return await this.authService.post<ConnectBrokerUidResult>('/connect-broker-uid', {
        exchangeUid,
        brokerSlug
      });
    } catch {
      return {
        userId: 'user-001-f0',
        exchangeUid,
        tier: 'f0',
        isIdempotent: true
      };
    }
  }

  async updateChildRebateRate(
    targetUserId: string,
    newRate: number,
    reason?: string
  ): Promise<UpdateRebateRateResult> {
    try {
      return await this.authService.put<UpdateRebateRateResult>(
        `/users/${targetUserId}/rebate-rate`,
        {
          newRate: newRate.toString(),
          reason
        }
      );
    } catch {
      return { userId: targetUserId, newRate };
    }
  }
}

export const overviewService = new OverviewService();
```

---

## 4. SEQUENCE DIAGRAMS (LUỒNG GIAO TIẾP DỮ LIỆU)

### 4.1. Luồng gọi API Tiêu chuẩn (Standard REST Call)

```mermaid
sequenceDiagram
    autonumber
    actor UI as UI Component / Hook
    participant S as brokerService (BrokerService)
    participant BS as BaseService (fetch)
    participant GW as Next.js API Gateway (/api/broker/[...path])
    participant MS as Upstream Broker Microservice

    UI->>S: brokerService.getTree('exness')
    Note over S: BaseService cấu hình baseURL = '/api/broker'
    S->>BS: this.get('/users/tree?brokerSlug=exness')
    BS->>GW: fetch('http://localhost:3000/api/broker/users/tree?brokerSlug=exness')

    Note over GW: generic-proxy.ts xử lý:<br/>1. Lấy token zentrix_access_token<br/>2. Gắn header X-Broker-API-Key<br/>3. Ánh xạ sang BROKER_SERVICE_URL

    GW->>MS: GET https://broker-api.zentrix.internal/api/v1/broker/users/tree?brokerSlug=exness
    MS-->>GW: Upstream Raw JSON Data

    Note over GW: generic-proxy bọc response qua successResponse()<br/>{ success: true, data: { nodes, edges } }

    GW-->>BS: HTTP 200 { success: true, data: { nodes, edges } }
    Note over BS: handleResponse() unwrap data<br/>trả về { nodes, edges }
    BS-->>S: { nodes, edges }
    S-->>UI: TreeResponse (Đã chuẩn hóa định dạng)
```

---

### 4.2. Luồng Fallback khi Backend Gián đoạn (Smart Mock Fallback)

```mermaid
sequenceDiagram
    autonumber
    actor UI as UI Component / Hook
    participant S as overviewService (OverviewService)
    participant BS as BaseService (fetch)
    participant GW as Next.js API Gateway (/api/analytics)

    UI->>S: overviewService.getPendingBalance('0x71C...3902')
    S->>BS: this.get('/balances/pending?wallet=0x71C...3902')
    BS->>GW: fetch('/api/analytics/balances/pending?wallet=0x71C...3902')

    Note over GW: Upstream Analytics Service bị timeout hoặc 503 Service Unavailable
    GW-->>BS: HTTP 502 Bad Gateway / Connection Error

    Note over BS: handleResponse ném ApiError
    BS-->>S: catch (err: ApiError)

    Note over S: Smart Mock Fallback kích hoạt:<br/>Trả về pendingAmount: '12450.50', currency: 'USD'
    S-->>UI: PendingBalance (Dữ liệu Mock có kiểu chuẩn)
    Note over UI: UI hiển thị bình thường, không crash
```

---

## 5. HƯỚNG DẪN MỞ RỘNG & THÊM SERVICE MỚI

Khi cần bổ sung một Microservice mới vào hệ thống Zentrix, thực hiện theo 3 bước sau:

### Bước 1: Đăng ký Microservice tại `constants.ts`

Thêm cấu hình vào `SERVICE_CONFIGS` trong `src/lib/gateway/constants.ts`:

```typescript
export const SERVICE_CONFIGS: Record<string, ServiceConfig> = {
  // ...
  PAYMENT: {
    name: 'Payment & Payout Service',
    baseUrl: process.env.PAYMENT_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/payment',
    apiKeyHeader: 'X-Payment-API-Key',
    apiKey: process.env.PAYMENT_SERVICE_API_KEY
  }
};
```

### Bước 2: Tạo Route Handler Catch-all trong `src/app/api/`

Tạo file `src/app/api/payment/[...path]/route.ts`:

```typescript
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { createProxyHandler, createRouteHandlers } from '@/lib/gateway/generic-proxy';

const handler = createProxyHandler(SERVICE_CONFIGS.PAYMENT);
export const { GET, POST, PUT, PATCH, DELETE, OPTIONS } = createRouteHandlers(handler);
```

### Bước 3: Tạo Client Feature Service kế thừa `BaseService`

Tạo file `src/lib/services/payment.service.ts`:

```typescript
import { BaseService } from './base.service';

export interface PayoutRequest {
  walletAddress: string;
  amount: string;
  currency: string;
}

export interface PayoutResponse {
  transactionId: string;
  status: 'pending' | 'completed';
}

export class PaymentService extends BaseService {
  constructor() {
    super('/api/payment');
  }

  async requestPayout(payload: PayoutRequest): Promise<PayoutResponse> {
    try {
      return await this.post<PayoutResponse>('/payouts', payload);
    } catch {
      // Smart Mock Fallback
      return {
        transactionId: `tx-mock-${Date.now()}`,
        status: 'pending'
      };
    }
  }
}

export const paymentService = new PaymentService();
```

Export service trong `src/lib/services/index.ts`:

```typescript
export * from './payment.service';
```
