# FaerieHouse

Website giới thiệu nhà Faerie, thành viên, hành trình hoạt động và tin tức.

## Chạy tại máy

Yêu cầu Node.js 22.13 trở lên.

```bash
npm ci
npm run dev
```

## Kiểm tra

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm test            # build + toàn bộ test (node:test)
npm run test:unit   # chỉ chạy test, dùng bản build có sẵn trong dist/
```

Trên Windows với Node 25, `vinext build` in "Build complete" rồi có thể thoát với mã lỗi (lỗi libuv khi tắt tiến trình); bản build vẫn dùng được. Khi đó chạy `npm run build` rồi `npm run test:unit`.

## Triển khai

Website là bản xuất tĩnh (`dist/client`). Nội dung tin tức, thành viên và popup được tải từ API (`NEXT_PUBLIC_FAERIE_API_URL`, mặc định `https://faerienews-backend.onrender.com`).

**Vercel** (bản build sẵn, không build trên Vercel):

```bash
RENDER_STATIC_EXPORT=true NEXT_PUBLIC_SITE_URL=https://faeriehouse.vercel.app/ npm run build
npm run vercel:prepare   # ghi dist/client/vercel.json (security headers + CSP) và kiểm tra output
cd dist/client && vercel deploy          # preview; chỉ thêm --prod khi đã được duyệt
```

`vercel:prepare` tính CSP từ các script nội tuyến của chính bản build, xoá các file không được public (`.vite/`, `_headers`, `.assetsignore`, `.env*`) và từ chối triển khai nếu output còn source map, file server hoặc file nội bộ. Build lại thì phải chạy lại bước này. Chi tiết: `docs/production-hardening/`.

**GitHub Pages**: `.github/workflows/deploy-pages.yml`. **Render**: `render.yaml`.

Campus TP.HCM và Quy Nhơn dùng chung trải nghiệm trên website; Quy Nhơn có không gian riêng tại `/quy-nhon/` với dữ liệu thành viên, tin tức và popup được tải theo campus.

## Ảnh gốc

`public/` chỉ chứa ảnh website thực sự dùng (WebP). Ảnh gốc (JPG) nằm trong `Images/` và không được triển khai.
