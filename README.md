# DXMD Platform (`dxmd.vn`) — Modular Monolith Monorepo

Hệ sinh thái số của **Công ty Cổ phần DXMD Việt Nam (DatXanh Services)**, tổ chức theo kiến trúc **Modular Monolith** trên **Turborepo + npm workspaces** (Next.js 16 App Router + Turbopack, React 19, Tailwind CSS v4) và deploy **1 project duy nhất lên Vercel**.

Kiến trúc này sẵn sàng mở rộng sang **Next.js Multi-Zones** (qua `beforeFiles` `rewrites()`) mà không cần sửa code điều hướng nhờ component `@dxmd/ui/cross-zone-link`.

## Cấu trúc Monorepo

```text
├── apps/
│   └── web/               # @dxmd/web — Next.js 16 (Bản đồ 3D, Tin tức, Avatar, Thư mời, Dashboard)
├── packages/
│   ├── config/            # @dxmd/config — tsconfig, securityHeaders, remotePatterns, buildZoneRewrites()
│   ├── shared/            # @dxmd/shared — types, utils, smartSearch
│   ├── wp-client/         # @dxmd/wp-client — wpFetch (TLS Let's Encrypt YE2/Root YE), projects, news
│   ├── db/                # @dxmd/db — Drizzle ORM schema, Neon Pool, migrations, avatarTemplates cache
│   ├── seo/               # @dxmd/seo — safeJsonLd, Schema.org builders (Local SEO, NewsArticle, WebApp)
│   └── ui/                # @dxmd/ui — shadcn/ui primitives, DxmdLogo, CrossZoneLink
├── turbo.json
├── package.json
└── .env.example
```

## Chạy local

1. Sao chép `.env.example` thành `.env` (ở root) và `apps/web/.env`, điền các biến môi trường cần thiết.
2. Cài đặt dependencies & chạy dev server (cổng `3005`):
   ```bash
   npm install
   npm run dev
   ```
3. Các lệnh thường dùng:
   - `npm run typecheck` — Kiểm tra TypeScript toàn bộ monorepo (`turbo run typecheck`)
   - `npm run build` — Build production (`turbo run build`)
   - `npm run lint` — Chạy ESLint
   - `npm run db:generate` / `npm run db:migrate` / `npm run db:studio` — Quản lý Drizzle ORM (`@dxmd/db`)

## Deploy 1 project lên Vercel

1. Trong **Vercel Project Settings → General → Root Directory**, đặt là **`apps/web`** (Vercel sẽ tự nhận diện Next.js 16 + npm workspaces ở root và cài dependencies chính xác).
2. Khai báo **Environment Variables**:
   - `NEXT_PUBLIC_SITE_URL=https://dxmd.vn`
   - `NEXT_PUBLIC_MAPBOX_TOKEN`
   - `POSTGRES_URL`
   - `WP_USERNAME`, `WP_APP_PASSWORD`, `WP_REST_URL`
3. *(Tùy chọn — khi tách zone sau này)*: Điền `NEWS_ZONE_URL`, `CAMPAIGNS_ZONE_URL`, `ADMIN_ZONE_URL` và `NEXT_PUBLIC_EXTERNAL_ZONES` để kích hoạt `beforeFiles` `rewrites()` trong `apps/web/next.config.ts` mà không cần sửa code.
