import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found-page">
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element -- static emblem, same as the rest of the site */}
        <img className="not-found-emblem" src="/images/realm/faerie-emblem-512.webp" alt="" width={120} height={120} loading="lazy" decoding="async" />
        <span className="not-found-code">FAERIE / 404</span>
        <h1>CHƯA TÌM THẤY<br /><em>TRANG NÀY.</em></h1>
        <p>Đường dẫn có thể đã thay đổi. Hãy quay về Faerie House để tiếp tục khám phá.</p>
        <Link href="/">Về trang chủ <span aria-hidden="true">↗</span></Link>
      </div>
    </main>
  );
}
