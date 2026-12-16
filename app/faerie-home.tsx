"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import EventPromoDialog, { type PromoSettings } from "./event-promo-dialog";
import MemberProfileDialog, { type MemberDetails } from "./member-profile-dialog";
import { campusFromIpLocation, IP_CAMPUS_KEY, MANUAL_CAMPUS_KEY } from "./campus-routing";
import { chapterNumber, ForestLayers, MagicalParticles, OrnamentalDivider, RuneCircle, RuneIcon, SectionHeading } from "./realm-ui";

type Tab = "Introduce" | "members" | "top20" | "news";
type NavSection = "home" | "about" | "members" | "stories" | "news";
type RosterYear = 2026;
type MemberGroup = "Mentor" | "Supporter" | "Leadership" | "Member";

type MemberProfile = MemberDetails & {
  group: MemberGroup;
  photo?: string;
};

type FaerieEvent = {
  id?: string;
  body?: string;
  bodyBlocks?: { runs: { text: string; bold?: boolean; italic?: boolean; underline?: boolean; size?: number }[] }[];
  date: string;
  year: string;
  title: string;
  description: string;
  tag: string;
  location: string;
  tone: string;
  images?: string[];
};

const displayDate = (date: string, year: string) => `${date.replace(".", "/")}/${year}`;

const apiBaseUrl = (process.env.NEXT_PUBLIC_FAERIE_API_URL ?? "https://faerienews-backend.onrender.com").replace(/\/$/, "");

function newsStoryKey(story: FaerieEvent) {
  if (story.id) return story.id;
  const stableTitle = /^Kick Off\s*[—–-]/i.test(story.title) ? "Kick Off" : story.title;
  const title = stableTitle.toLocaleLowerCase("vi").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${story.year}-${story.date.replace(".", "-")}-${title}`;
}

const eventStories: Record<string, string> = {
  "02.07-Khởi động đội ngũ Faerie": "Faerie 2026 bắt đầu bằng một buổi gặp gỡ để các thành viên trong đội ngũ điều hành nhìn về cùng một hướng. Đây là dịp cả nhà làm quen, chia sẻ tinh thần chung và mở ra chương đầu tiên của hành trình mới.\n\nTừ điểm khởi đầu ấy, những kế hoạch được đặt xuống bàn và câu chuyện Faerie 2026 dần thành hình. Bộ ảnh ghi lại những gương mặt, cuộc gặp gỡ và không khí của ngày mở màn.",
  "15.07-Buổi họp trực tiếp đầu tiên": "Sau những lần trò chuyện qua màn hình, Faerie có buổi họp trực tiếp đầu tiên. Những cái tên quen thuộc nay có thể ngồi cạnh nhau, cùng trao đổi và bắt đầu hiểu nhau nhiều hơn.\n\nBuổi gặp gỡ không chỉ để nói về kế hoạch phía trước mà còn là một bước nhỏ để tập thể trở nên gần gũi. Những khung hình bên dưới lưu lại khoảnh khắc đầu tiên ấy.",
  "16.08-Team Building": "Team Building là một ngày dành cho việc cùng nhau thử thách và phối hợp. Mỗi hoạt động là cơ hội để thành viên Faerie quan sát, lắng nghe và tìm ra cách đồng hành với nhau.\n\nĐiều còn lại sau một ngày kết nối là sự thấu hiểu và tinh thần đồng đội. Cùng nhìn lại những khoảnh khắc đã góp phần đưa cả nhà gần nhau hơn.",
  "25.08-Kick Off Faerie 2026": "Chặng đường mới của Faerie được khởi động trong buổi Kick Off ngày 25/08. Cả nhà cùng gặp gỡ, chia sẻ những mục tiêu trước mắt và chuẩn bị tinh thần cho các hoạt động tiếp theo.\n\nMỗi dấu mốc bắt đầu đều mang theo sự háo hức riêng. Những bức ảnh ở đây là lát cắt của ngày cả tập thể cùng hướng về một hành trình mới.",
  "02.09-Chào mừng Quốc khánh": "Trong không khí Quốc khánh, Faerie cùng lưu giữ những khoảnh khắc mang sắc màu Việt Nam. Đây là dịp để cả nhà hòa chung niềm vui và thể hiện niềm tự hào theo cách của mình.\n\nCùng xem lại những hình ảnh của hoạt động Chào mừng Quốc khánh, nơi tinh thần tập thể Faerie gặp gỡ không khí của ngày lễ.",
  "03.09-Welcome Day 1": "Welcome Day đầu tiên mở ra những cuộc gặp gỡ giữa Faerie và các gương mặt mới tại Đại học FPT TP.HCM. Từ lời chào, nụ cười đến những tương tác ban đầu, mỗi khoảnh khắc đều góp phần tạo nên không khí ngày hội.\n\nVới Faerie, đây là điểm bắt đầu của những kết nối mới. Bộ ảnh bên dưới ghi lại năng lượng và những dấu ấn đầu tiên của Welcome Day.",
  "04.09-Welcome Day 2": "Ngày thứ hai của Welcome Day tiếp nối lời chào mà Faerie dành cho các tân sinh viên. Thêm những cuộc gặp gỡ, thêm hoạt động và thêm những gương mặt góp mặt trong câu chuyện của nhà.\n\nTừ ngày đầu tiên đến ngày thứ hai, điều đáng nhớ vẫn là những kết nối được tạo ra. Cùng nhìn lại những hình ảnh và kỷ niệm của Welcome Day 2.",
  "15.08-Khởi động Faerie Quy Nhơn 2026": "Faerie Quy Nhơn 2026 chính thức khởi động hành trình với sự góp mặt của các thành viên đầy nhiệt huyết. Đây là cột mốc mở đầu để cả nhà cùng nhìn về một hướng và chuẩn bị cho các hoạt động tiếp theo.\n\nCùng nhìn lại những khoảnh khắc đầu tiên đánh dấu sự xuất hiện của nhà Faerie tại Đại học FPT Quy Nhơn.",
  "28.08-Buổi họp mặt trực tiếp đầu tiên": "Buổi gặp mặt trực tiếp đầu tiên của nhà Faerie Quy Nhơn mang lại nhiều cảm xúc và sự gắn kết. Các thành viên cùng trao đổi về kế hoạch đồng hành cùng tân sinh viên và xây dựng ngôi nhà chung.\n\nNhững nụ cười và tinh thần nhiệt huyết đã biến buổi họp thành một kỷ niệm khó quên.",
  "12.09-Team Building Kết Nối": "Một ngày Team Building trọn vẹn của Faerie Quy Nhơn với nhiều hoạt động thử thách tinh thần đồng đội. Mỗi trò chơi là một cơ hội để các thành viên hiểu nhau hơn và gắn kết bền chặt hơn.\n\nNăng lượng và tinh thần đoàn kết chính là điều tuyệt vời nhất mà cả nhà cùng tạo nên.",
  "25.09-Chào đón Tân Sinh Viên Khóa Mới": "Faerie Quy Nhơn nồng nhiệt chào đón các bạn tân sinh viên khóa mới đến với Đại học FPT Quy Nhơn. Sự kiện tràn ngập nụ cười, lời chào và những chia sẻ bổ ích cho chặng đường đại học sắp tới.\n\nChúc các bạn tân sinh viên có một khởi đầu thật rực rỡ cùng nhà Faerie!",
  "08.09-BUỔI RA MẮT VÀ GẶP GỠ TÂN SINH VIÊN NHÀ FAERIE: NƠI NHỮNG TRÁI TIM LẦN ĐẦU CHẠM NHỊP THANH XUÂN ✨🧚": "Trong bầu không khí rộn ràng chào đón thế hệ tân sinh viên mới chính thức bước chân vào giảng đường đại học, vừa qua, Nhà Faerie (thuộc chương trình Brothers & Sisters – FPTU Quy Nhơn) đã tổ chức thành công buổi lễ ra mắt và gặp gỡ đầu tiên dành cho các bạn tân sinh viên (TSV). Không đơn thuần là một buổi họp mặt làm quen, đây thực sự là dấu mốc khởi đầu đầy ấm áp, mở ra hành trình gắn kết giữa những người anh, người chị đi trước và những \"mảnh ghép\" mới đầy nhiệt huyết của đại gia đình Faerie.\n\nDưới sự dẫn dắt tận tâm, gần gũi của bộ đôi Mentor Việt Phương và Yến Nhi, cùng sự hỗ trợ kết nối, điều phối nhịp nhàng của Phương Anh và các thành viên nòng cốt, buổi gặp gỡ đã diễn ra trọn vẹn với nhiều cung bậc cảm xúc đáng nhớ:\n\nXóa nhòa khoảng cách từ những lời chào đầu tiên: Những phút giây bỡ ngỡ, rụt rè ban đầu khi bước vào một tập thể mới đã nhanh chóng tan biến nhờ sự đón tiếp nồng nhiệt của đại gia đình Nhà Faerie. Từng thành viên mới đều có cơ hội bước lên giới thiệu bản thân, chia sẻ sở thích, cá tính riêng, qua đó giúp cả nhà nhận ra những nét tính cách thú vị và đa sắc màu của thế hệ TSV năm nay.\n\nBùng nổ tiếng cười qua chuỗi hoạt động tương tác: Các trò chơi làm quen (Ice-breaking) được thiết kế khéo léo đã biến không gian buổi gặp mặt trở nên sôi động hơn bao giờ hết. Những tràng cười giòn tan, những màn phối hợp ngẫu hứng nhưng ăn ý đến bất ngờ đã giúp các bạn tân sinh viên nhanh chóng \"bắt sóng\" với nhau, biến những người bạn mới quen trở thành những người đồng đội thân thiết chỉ sau ít phút.\n\nLắng nghe, sẻ chia và tiếp lửa hành trình mới: Dành trọn tâm huyết cho đàn em, hai Mentor Việt Phương, Yến Nhi cùng các anh chị khóa trên đã cởi mở chia sẻ những kinh nghiệm quý báu về môi trường học tập, kỹ năng hòa nhập đời sống sinh viên tại FPTU Quy Nhơn, cũng như giải đáp tận tình mọi thắc mắc của các bạn TSV. Đồng thời, những định hướng và kế hoạch hoạt động sắp tới của Nhà Faerie trong khuôn khổ Brothers & Sisters cũng được bật mí, khơi dậy tinh thần hào hứng và quyết tâm chinh phục thử thách của toàn thể thành viên.\n\nBuổi ra mắt khép lại bằng những bức ảnh lưu niệm rạng rỡ nụ cười – minh chứng rõ nét nhất cho tinh thần đoàn kết, yêu thương và sẵn sàng đồng hành cùng nhau của Nhà Faerie.\n\nMột lần nữa, xin nhiệt liệt chào mừng các bạn tân sinh viên đã chính thức trở thành một phần không thể thiếu của Nhà Faerie! Chúc cho những năm tháng thanh xuân của các bạn tại FPTU Quy Nhơn sẽ luôn rực rỡ, tràn đầy năng lượng và viết nên thật nhiều kỷ niệm đẹp dưới mái nhà chung Brothers & Sisters! 💙🔥",
};

function NewsStoryPage({ story, loading, error, onBack, backLabel, isQuyNhon = false }: { story?: FaerieEvent; loading: boolean; error: boolean; onBack: () => void; backLabel: string; isQuyNhon?: boolean }) {
  if (!story) {
    return (
      <div className="news-story-page news-story-empty page-enter">
        <div className="section-shell"><button type="button" className="news-story-back" onClick={onBack}>← Trở về {backLabel}</button>
          <RuneIcon kind="eye" size={44} className="news-story-empty-rune" />
          <h1>{loading ? "ĐANG TẢI BÀI VIẾT..." : error ? "CHƯA KẾT NỐI ĐƯỢC TIN MỚI." : "KHÔNG TÌM THẤY BÀI VIẾT."}</h1>
          {!loading && <p>{error ? "Máy chủ tin tức có thể đang khởi động. Vui lòng thử tải lại sau ít phút." : "Bài viết này có thể đã được gỡ hoặc đường dẫn không còn đúng."}</p>}
          {error && <button type="button" className="news-story-back" onClick={() => window.location.reload()}>Thử tải lại ↻</button>}
        </div>
      </div>
    );
  }

  const articleText = story.body || eventStories[`${story.date}-${story.title}`] || story.description;
  const paragraphs = articleText.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
  const richBlocks = Array.isArray(story.bodyBlocks) ? story.bodyBlocks.slice(0, 100).filter((block) =>
    Array.isArray(block?.runs) && block.runs.some((run) => typeof run?.text === "string" && run.text.trim())) : [];
  const images = story.images ?? [];
  return (
    <article className="news-story-page page-enter">
      <header className="news-story-header">
        {images[0] ? (
          <figure className="news-story-cover">
            <img src={normalizeAssetUrl(images[0], isQuyNhon)} alt={`${story.title} — ảnh 1`} fetchPriority="high" />
            <figcaption>FAERIE HOUSE / {story.year}</figcaption>
          </figure>
        ) : (
          <div className="news-story-cover news-story-cover-empty"><RuneIcon kind="wing" size={96} /></div>
        )}
        <div className="news-story-heading section-shell">
          <button type="button" className="news-story-back" onClick={onBack}>← Trở về {backLabel}</button>
          <p className="realm-kicker"><span className="realm-kicker-index">✦</span><span className="realm-kicker-bar" aria-hidden="true" />FAERIE STORY / {story.tag}</p>
          <h1>{story.title}</h1>
          <div className="news-story-meta">
            <time dateTime={`${story.year}-${story.date.slice(3, 5)}-${story.date.slice(0, 2)}`}>{displayDate(story.date, story.year)}</time>
            <span>{story.location}</span>
            <span>{images.length.toString().padStart(2, "0")} hình ảnh</span>
          </div>
        </div>
      </header>
      <section className="news-story-article section-shell" aria-label={`Bài viết ${story.title}`}>
        <div className="news-story-aside"><span>01 / CÂU CHUYỆN</span><strong>{displayDate(story.date, story.year)}</strong><small>{story.location}</small></div>
        <div className="news-story-prose">
          {richBlocks.length ? richBlocks.map((block, blockIndex) => (
            <p key={blockIndex}>
              {block.runs.slice(0, 200).filter((run) => typeof run?.text === "string").map((run, runIndex) => {
                const size = Number.isInteger(run.size) && (run.size ?? 0) >= 1 && (run.size ?? 0) <= 7 ? run.size : 0;
                const bold = run.bold ? <strong>{run.text}</strong> : run.text;
                const italic = run.italic ? <em>{bold}</em> : bold;
                return <span key={runIndex} className={size ? `news-text-size-${size}` : undefined}>{run.underline ? <u>{italic}</u> : italic}</span>;
              })}
            </p>
          )) : paragraphs.map((paragraph, index) => <p key={index} className={index === 0 ? "lead" : ""}>{paragraph}</p>)}
        </div>
      </section>
      {images.length > 1 && (
        <section className="news-story-gallery section-shell" aria-label={`Hình ảnh ${story.title}`}>
          <OrnamentalDivider label="02 / HÌNH ẢNH" />
          <div className="news-story-gallery-heading"><h2>NHỮNG KHOẢNH KHẮC<br /><em>ĐÁNG NHỚ.</em></h2></div>
          <div className="news-story-gallery-grid">{images.slice(1).map((src, index) => (
            <figure key={`${src}-${index}`}><img src={normalizeAssetUrl(src, isQuyNhon)} alt={`${story.title} — ảnh ${index + 2}`} loading="lazy" decoding="async" /><figcaption>{String(index + 2).padStart(2, "0")} / {String(images.length).padStart(2, "0")}</figcaption></figure>
          ))}</div>
        </section>
      )}
      <div className="news-story-footer section-shell"><button type="button" className="news-story-back" onClick={onBack}>← Xem tất cả News</button></div>
    </article>
  );
}

function ChampionCard({ person, photo, order, onOpen, variant = "standard" }: {
  person: MemberProfile & { index: number }; photo?: string; order: number; onOpen: () => void; variant?: "standard" | "featured";
}) {
  return (
    <article className={`member-card champion-card-${variant}${person.message?.trim() ? " has-quote" : ""}`} data-reveal style={{ transitionDelay: `${Math.min(order % 5, 4) * 55}ms` }}>
      <button type="button" className="member-card-button" aria-haspopup="dialog" onClick={onOpen}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const x = (event.clientX - box.left) / box.width;
          const y = (event.clientY - box.top) / box.height;
          event.currentTarget.style.setProperty("--spot-x", `${x * 100}%`);
          event.currentTarget.style.setProperty("--spot-y", `${y * 100}%`);
          // Gentle champion-card tilt (applied by CSS only for fine pointers).
          event.currentTarget.style.setProperty("--ry", `${((x - .5) * 7).toFixed(2)}deg`);
          event.currentTarget.style.setProperty("--rx", `${((.5 - y) * 6).toFixed(2)}deg`);
        }}
        onPointerLeave={(event) => {
          event.currentTarget.style.setProperty("--rx", "0deg");
          event.currentTarget.style.setProperty("--ry", "0deg");
        }}>
        <div className="member-card-surface">
          <div className={`avatar ${photo ? "has-photo" : avatarTones[person.index % avatarTones.length]}`}>
            {/* Initials stay underneath the photo, so a card never looks empty while it loads. */}
            <span aria-hidden="true">{initials(person.name)}</span>
            {photo && <img src={photo} srcSet={cardSrcSet(photo)} sizes={variant === "featured" ? "(max-width: 767px) 44vw, 330px" : "(max-width: 767px) 46vw, (max-width: 1023px) 30vw, 220px"} alt="" loading="lazy" decoding="async" />}
            <small aria-hidden="true">{(person.index + 1).toString().padStart(2, "0")}</small>
          </div>
          <div className="member-front-info">
            <span className="member-front-role">{person.title}</span>
            <strong>{person.name}</strong>
            {person.message?.trim() && <p className="member-front-quote">“{person.message.trim()}”</p>}
            <span className="member-front-meta">Xem hồ sơ <i aria-hidden="true">↗</i></span>
          </div>
          <span className="champion-corners" aria-hidden="true" />
        </div>
      </button>
    </article>
  );
}

function normalizeAssetUrl(src?: string, isQuyNhon = false): string {
  if (!src) return "";
  // Nếu là link tuyệt đối (http://, https://) hoặc bắt đầu bằng '/', giữ nguyên:
  if (/^https?:\/\//i.test(src) || src.startsWith("/")) {
    return src;
  }
  // Chỉ nối '../' khi là đường dẫn tương đối cục bộ trên trang Quy Nhơn:
  return isQuyNhon && !src.startsWith("..") ? `../${src}` : src;
}

function EventPhotoGallery({ images, title }: { images: string[]; title: string }) {
  const galleryRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [transitionId, setTransitionId] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const gallery = galleryRef.current;
    if (!gallery || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: "120px 0px",
    });
    observer.observe(gallery);
    return () => observer.disconnect();
  }, []);

  const showPhoto = (nextIndex: number, nextDirection: 1 | -1) => {
    if (nextIndex === activeIndex) return;
    setPreviousIndex(activeIndex);
    setDirection(nextDirection);
    setActiveIndex(nextIndex);
    setTransitionId((id) => id + 1);
  };

  useEffect(() => {
    if (paused || !visible || images.length < 2 || document.hidden ||
        window.matchMedia("(max-width: 760px), (prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setTimeout(() => {
      setPreviousIndex(activeIndex);
      setDirection(1);
      setActiveIndex((activeIndex + 1) % images.length);
      setTransitionId((id) => id + 1);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [activeIndex, images.length, paused, visible]);

  const previousPhoto = () => showPhoto((activeIndex - 1 + images.length) % images.length, -1);
  const nextPhoto = () => showPhoto((activeIndex + 1) % images.length, 1);

  return (
    <div
      ref={galleryRef}
      className="event-photo-gallery"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(event) => {
        touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
      }}
      onTouchEnd={(event) => {
        if (!touchStart.current) return;
        const dx = event.changedTouches[0].clientX - touchStart.current.x;
        const dy = event.changedTouches[0].clientY - touchStart.current.y;
        touchStart.current = null;
        if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
        if (dx < 0) nextPhoto();
        else previousPhoto();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") { event.preventDefault(); nextPhoto(); }
        if (event.key === "ArrowLeft") { event.preventDefault(); previousPhoto(); }
      }}
    >
      {previousIndex !== null && (
        <img
          key={`out-${previousIndex}-${transitionId}`}
          className={`event-photo-image is-leaving ${direction === 1 ? "to-left" : "to-right"}`}
          src={images[previousIndex]}
          alt=""
          aria-hidden="true"
          decoding="async"
          onAnimationEnd={() => setPreviousIndex(null)}
        />
      )}
      <img
        key={`in-${activeIndex}-${transitionId}`}
        className={`event-photo-image ${previousIndex === null ? "is-current" : `is-entering ${direction === 1 ? "from-right" : "from-left"}`}`}
        src={images[activeIndex]}
        alt={`Ảnh ${title} số ${activeIndex + 1}`}
        loading="lazy"
        decoding="async"
      />

      {images.length > 1 && (
        <>
          <span className="event-gallery-count" aria-hidden="true">{String(activeIndex + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}</span>
          <button type="button" className="event-gallery-arrow previous" onClick={previousPhoto} aria-label={`Xem ảnh trước của ${title}`}>
            <span aria-hidden="true">←</span>
          </button>
          <button type="button" className="event-gallery-arrow next" onClick={nextPhoto} aria-label={`Xem ảnh tiếp theo của ${title}`}>
            <span aria-hidden="true">→</span>
          </button>
          <div className="event-gallery-dots" role="group" aria-label={`Chọn ảnh của ${title}`}>
            {images.map((image, index) => (
              <button
                type="button"
                key={image}
                className={activeIndex === index ? "active" : ""}
                aria-label={`Xem ảnh ${index + 1} của ${title}`}
                aria-pressed={activeIndex === index}
                onClick={() => showPhoto(index, index > activeIndex ? 1 : -1)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const events2026: FaerieEvent[] = [
    {
      id: "2026-02-07-kick-off",
      date: "02.07",
      year: "2026",
      title: "Khởi động đội ngũ Faerie",
      description:
        "Cột mốc mở đầu hành trình Faerie 2026 — gặp gỡ đội ngũ điều hành, thống nhất tinh thần và cùng nhau viết chương đầu tiên.",
      tag: "Gặp gỡ đội ngũ",
      location: "FPTU TP.HCM",
      tone: "mint",
      images: [
        "images/events/2026/kickoff/KickOff2026.webp",
        "images/events/2026/kickoff/KickOff2026_1.webp",
        "images/events/2026/kickoff/KickOff2026_2.webp",
        "images/events/2026/kickoff/KickOff2026_3.webp",
        "images/events/2026/kickoff/KickOff2026_4.webp",
        "images/events/2026/kickoff/KickOff2026_5.webp",
        "images/events/2026/kickoff/KickOff2026_6.webp",
      ],
    },
    {
      id: "2026-15-07-hop-offline-lan-dau",
      date: "15.07",
      year: "2026",
      title: "Buổi họp trực tiếp đầu tiên",
      description:
        "Buổi gặp mặt trực tiếp đầu tiên của cả nhà, nơi những cái tên trên màn hình trở thành bạn bè và những kế hoạch bắt đầu thành hình.",
      tag: "Gặp gỡ",
      location: "TP.HCM",
      tone: "fern",
      images: [
        "images/events/2026/offline/HopOffline_1.webp",
        "images/events/2026/offline/HopOffline_2.webp",
        "images/events/2026/offline/HopOffline_3.webp",
        "images/events/2026/offline/HopOffline_4.webp",
        "images/events/2026/offline/HopOffline_5.webp",
        "images/events/2026/offline/HopOffline_6.webp",
        "images/events/2026/offline/HopOffline_7.webp",
      ],
    },
    {
      date: "16.08",
      year: "2026",
      title: "Team Building",
      description:
        "Một ngày cùng thử thách, phối hợp và kết nối để mỗi thành viên hiểu nhau hơn, đồng lòng hơn trên hành trình Faerie.",
      tag: "Kết nối",
      location: "TP.HCM",
      tone: "mint",
      images: [
        "images/events/2026/team-building/TeamBuilding_1.webp",
        "images/events/2026/team-building/TeamBuilding_2.webp",
        "images/events/2026/team-building/TeamBuilding_3.webp",
        "images/events/2026/team-building/TeamBuilding_4.webp",
        "images/events/2026/team-building/TeamBuilding_5.webp",
        "images/events/2026/team-building/TeamBuilding_6.webp",
        "images/events/2026/team-building/TeamBuilding_7.webp",
        "images/events/2026/team-building/TeamBuilding_8.webp",
      ],
    },
    {
      id: "2026-25-08-kick-off",
      date: "25.08",
      year: "2026",
      title: "Kick Off Faerie 2026",
      description:
        "Cột mốc khởi động chặng đường mới, nơi cả nhà cùng gặp gỡ, chia sẻ mục tiêu và sẵn sàng tạo nên những dấu ấn tiếp theo.",
      tag: "Kick Off",
      location: "FPTU TP.HCM",
      tone: "fern",
      images: [
        "images/events/2026/kickoff-august/KickOff_1.webp",
        "images/events/2026/kickoff-august/KickOff_2.webp",
        "images/events/2026/kickoff-august/KickOff_3.webp",
        "images/events/2026/kickoff-august/KickOff_4.webp",
        "images/events/2026/kickoff-august/KickOff_6.webp",
      ],
    },
    {
      id: "2026-02-09-chao-mung-quoc-khanh",
      date: "02.09",
      year: "2026",
      title: "Chào mừng Quốc khánh",
      description:
        "Faerie cùng hòa chung không khí Quốc khánh, lưu lại những khoảnh khắc rực rỡ và niềm tự hào trong sắc màu Việt Nam.",
      tag: "Quốc khánh",
      location: "FPTU TP.HCM",
      tone: "mint",
      images: [
        "images/events/2026/national-day/QK_1.webp",
        "images/events/2026/national-day/QK_2.webp",
        "images/events/2026/national-day/QK_3.webp",
        "images/events/2026/national-day/QK_4.webp",
        "images/events/2026/national-day/QK_5.webp",
        "images/events/2026/national-day/QK_6.webp",
      ],
    },
    {
      date: "03.09",
      year: "2026",
      title: "Welcome Day 1",
      description:
        "Ngày đầu tiên Faerie chào đón những gương mặt mới bằng năng lượng, nụ cười và những kết nối đầu tiên tại Đại học FPT TP.HCM.",
      tag: "Welcome Day",
      location: "FPTU TP.HCM",
      tone: "fern",
      images: [
        "images/events/2026/welcome-day-1/WD_1.webp",
        "images/events/2026/welcome-day-1/WD_2.webp",
        "images/events/2026/welcome-day-1/WD_3.webp",
        "images/events/2026/welcome-day-1/WD_4.webp",
      ],
    },
    {
      date: "04.09",
      year: "2026",
      title: "Welcome Day 2",
      description:
        "Welcome Day tiếp tục với thêm nhiều cuộc gặp gỡ, hoạt động và kỷ niệm, nối dài lời chào của nhà Faerie dành cho tân sinh viên.",
      tag: "Welcome Day",
      location: "FPTU TP.HCM",
      tone: "mint",
      images: [
        "images/events/2026/welcome-day-2/WD2_1.webp",
        "images/events/2026/welcome-day-2/WD2_2.webp",
        "images/events/2026/welcome-day-2/WD2_3.webp",
        "images/events/2026/welcome-day-2/WD2_4.webp",
      ],
    },
];

const events2026QuyNhon: FaerieEvent[] = [
  {
    id: "2026-08-09-qn-ra-mat-tsv",
    date: "08.09",
    year: "2026",
    title: "BUỔI RA MẮT VÀ GẶP GỠ TÂN SINH VIÊN NHÀ FAERIE: NƠI NHỮNG TRÁI TIM LẦN ĐẦU CHẠM NHỊP THANH XUÂN ✨🧚",
    description: "Không đơn thuần là một buổi họp mặt làm quen, đây thực sự là dấu mốc khởi đầu đầy ấm áp, mở ra hành trình gắn kết giữa những người anh, người chị đi trước và những 'mảnh ghép' mới đầy nhiệt huyết của đại gia đình Faerie.",
    body: "Trong bầu không khí rộn ràng chào đón thế hệ tân sinh viên mới chính thức bước chân vào giảng đường đại học, vừa qua, Nhà Faerie (thuộc chương trình Brothers & Sisters – FPTU Quy Nhơn) đã tổ chức thành công buổi lễ ra mắt và gặp gỡ đầu tiên dành cho các bạn tân sinh viên (TSV). Không đơn thuần là một buổi họp mặt làm quen, đây thực sự là dấu mốc khởi đầu đầy ấm áp, mở ra hành trình gắn kết giữa những người anh, người chị đi trước và những \"mảnh ghép\" mới đầy nhiệt huyết của đại gia đình Faerie.\n\nDưới sự dẫn dắt tận tâm, gần gũi của bộ đôi Mentor Việt Phương và Yến Nhi, cùng sự hỗ trợ kết nối, điều phối nhịp nhàng của Phương Anh và các thành viên nòng cốt, buổi gặp gỡ đã diễn ra trọn vẹn với nhiều cung bậc cảm xúc đáng nhớ:\n\nXóa nhòa khoảng cách từ những lời chào đầu tiên: Những phút giây bỡ ngỡ, rụt rè ban đầu khi bước vào một tập thể mới đã nhanh chóng tan biến nhờ sự đón tiếp nồng nhiệt của đại gia đình Nhà Faerie. Từng thành viên mới đều có cơ hội bước lên giới thiệu bản thân, chia sẻ sở thích, cá tính riêng, qua đó giúp cả nhà nhận ra những nét tính cách thú vị và đa sắc màu của thế hệ TSV năm nay.\n\nBùng nổ tiếng cười qua chuỗi hoạt động tương tác: Các trò chơi làm quen (Ice-breaking) được thiết kế khéo léo đã biến không gian buổi gặp mặt trở nên sôi động hơn bao giờ hết. Những tràng cười giòn tan, những màn phối hợp ngẫu hứng nhưng ăn ý đến bất ngờ đã giúp các bạn tân sinh viên nhanh chóng \"bắt sóng\" với nhau, biến những người bạn mới quen trở thành những người đồng đội thân thiết chỉ sau ít phút.\n\nLắng nghe, sẻ chia và tiếp lửa hành trình mới: Dành trọn tâm huyết cho đàn em, hai Mentor Việt Phương, Yến Nhi cùng các anh chị khóa trên đã cởi mở chia sẻ những kinh nghiệm quý báu về môi trường học tập, kỹ năng hòa nhập đời sống sinh viên tại FPTU Quy Nhơn, cũng như giải đáp tận tình mọi thắc mắc của các bạn TSV. Đồng thời, những định hướng và kế hoạch hoạt động sắp tới của Nhà Faerie trong khuôn khổ Brothers & Sisters cũng được bật mí, khơi dậy tinh thần hào hứng và quyết tâm chinh phục thử thách của toàn thể thành viên.\n\nBuổi ra mắt khép lại bằng những bức ảnh lưu niệm rạng rỡ nụ cười – minh chứng rõ nét nhất cho tinh thần đoàn kết, yêu thương và sẵn sàng đồng hành cùng nhau của Nhà Faerie.\n\nMột lần nữa, xin nhiệt liệt chào mừng các bạn tân sinh viên đã chính thức trở thành một phần không thể thiếu của Nhà Faerie! Chúc cho những năm tháng thanh xuân của các bạn tại FPTU Quy Nhơn sẽ luôn rực rỡ, tràn đầy năng lượng và viết nên thật nhiều kỷ niệm đẹp dưới mái nhà chung Brothers & Sisters! 💙🔥",
    tag: "NEWS, STORIES, HOME",
    location: "FPTU Quy Nhơn",
    tone: "mint",
    images: [
      "/images/events/2026/quynhon/ra-mat-tsv/RaMatTSV_1.webp",
      "/images/events/2026/quynhon/ra-mat-tsv/RaMatTSV_2.webp",
      "/images/events/2026/quynhon/ra-mat-tsv/RaMatTSV_3.webp",
      "/images/events/2026/quynhon/ra-mat-tsv/RaMatTSV_4.webp",
    ],
  },
];

function memberRoleRank(title: string) {
  if (title === "Mentor") return 0;
  if (title === "Supporter") return 1;
  if (title === "Leader Nhà") return 2;
  if (title === "Sub Leader Nhà") return 3;
  if (title.startsWith("Leader Ban ")) return 4;
  if (title.startsWith("Sub Leader Ban ") || title.startsWith("Sublead Ban ")) return 5;
  return 6;
}

const roster2026: MemberProfile[] = ([
  { name: "Việt Phương", fullName: "Lê Việt Phương", title: "Mentor", group: "Mentor" },
  { name: "Nguyễn Trần Hạ My", title: "Supporter", group: "Supporter" },
  { name: "Phạm Lê Ý Linh", title: "Leader Nhà", group: "Leadership" },
  { name: "Vũ Thế Anh", title: "Sub Leader Nhà", group: "Leadership" },
  { name: "Huỳnh Quốc Bảo", title: "Member", group: "Member" },
  { name: "Đồng Thành Đạt", title: "Member", group: "Member" },
  { name: "Lê Thùy Dương", title: "Leader Ban Nghệ Thuật", group: "Leadership" },
  { name: "Hoàng Văn Đức Nhân", title: "Member", group: "Member" },
  { name: "Lê Hoàng Phước", title: "Member", group: "Member" },
  { name: "Cao Minh Thư", title: "Sub Leader Ban Văn Hóa", group: "Leadership" },
  { name: "Nguyễn Võ Gia Hiếu", title: "Member", group: "Member" },
  { name: "Nguyễn Hoàng Bảo Oanh", title: "Member", group: "Member" },
  { name: "Trần Thu Anh", title: "Leader Ban Media", group: "Leadership" },
  { name: "Nguyễn Gia Linh", title: "Member", group: "Member" },
  { name: "Lưu Trí Tâm", title: "Member", group: "Member" },
  { name: "Huỳnh Như Ý", title: "Member", group: "Member" },
  { name: "Hoàng Thị Quỳnh Lan", title: "Member", group: "Member" },
  { name: "Huỳnh Thị Trang Tường", title: "Member", group: "Member" },
  { name: "Dương Nguyễn Đông Quân", title: "Sub Leader Ban Event", group: "Leadership" },
  { name: "Triệu Trần Như Huỳnh", title: "Member", group: "Member" },
  { name: "Nguyễn Đan Huy", title: "Member", group: "Member" },
  { name: "Phạm Thị Thu Hằng", title: "Member", group: "Member" },
  { name: "Võ Khôi Nguyên", title: "Member", group: "Member" },
  { name: "Phou Mảu Quang", title: "Member", group: "Member" },
  { name: "Nguyễn Thanh Nhật Tân", title: "Sub Leader Ban Văn Hóa", group: "Leadership" },
  { name: "Trần Nhất Huy", title: "Member", group: "Member" },
  { name: "Vương Nguyễn Hồng Linh", title: "Leader Ban Event", group: "Leadership" },
  { name: "Trần Thanh Huyền", title: "Member", group: "Member" },
  { name: "Nguyễn Thành Nhân", title: "Member", group: "Member" },
  { name: "Trịnh Hoàng Khang", title: "Leader Ban Kỹ Thuật", group: "Leadership" },
  { name: "Lê Ngọc Trang", title: "Member", group: "Member" },
  { name: "Trần Đức Minh", title: "Member", group: "Member" },
  { name: "Phạm Gia Khiêm", title: "Member", group: "Member" },
  { name: "Trương Thảo Vi", title: "Member", group: "Member" },
] satisfies MemberProfile[]).sort((first, second) => memberRoleRank(first.title) - memberRoleRank(second.title));

const roster2026QuyNhon: MemberProfile[] = ([
  { name: "Lê Việt Phương", fullName: "Lê Việt Phương", title: "Mentor", group: "Mentor", photo: "images/members/2026/cards/quynhon/Mentor_PhuongLV.webp", introduction: "Mentor nhà Faerie Quy Nhơn 2026" },
  { name: "Nguyễn Thị Yến Nhi", fullName: "Nguyễn Thị Yến Nhi", title: "Supporter", group: "Supporter", photo: "images/members/2026/cards/quynhon/Supportive Mentor_NhiLTY.webp", introduction: "Supportive Mentor nhà Faerie Quy Nhơn 2026" },
  { name: "Đoàn Đệ", fullName: "Đoàn Đệ", title: "Supporter", group: "Supporter", photo: "images/members/2026/cards/quynhon/DoanDe.webp", introduction: "Supporter nhiệt huyết nhà Faerie Quy Nhơn" },
  { name: "Hồ Lê Hoàng Nhật", fullName: "Hồ Lê Hoàng Nhật", title: "Leader Nhà", group: "Leadership", photo: "images/members/2026/cards/quynhon/HoangNhat.webp", message: "Đoàn kết là sức mạnh!", introduction: "Leader nhà Faerie Quy Nhơn 2026" },
  { name: "Nguyễn Ánh Tín", fullName: "Nguyễn Ánh Tín", title: "Sub Leader Nhà", group: "Leadership", photo: "images/members/2026/cards/quynhon/AnhTin.webp", message: "Cùng nhau tạo nên những điều kỳ diệu", introduction: "Sub Leader nhà Faerie Quy Nhơn 2026" },
  { name: "Tô Lương Đình Hậu", fullName: "Tô Lương Đình Hậu", title: "Member", group: "Member", photo: "images/members/2026/cards/quynhon/DinhHau.webp" },
  { name: "Đỗ Thị Thanh Tâm", fullName: "Đỗ Thị Thanh Tâm", title: "Member", group: "Member", photo: "images/members/2026/cards/quynhon/Thanh_Tam.webp" },
  { name: "Trần Thanh Tâm", fullName: "Trần Thanh Tâm", title: "Member", group: "Member", photo: "images/members/2026/cards/quynhon/TranTam.webp" },
  { name: "Nguyễn Thảo Gia Hân", fullName: "Nguyễn Thảo Gia Hân", title: "Member", group: "Member", photo: "images/members/2026/cards/quynhon/GiaHan.webp" },
  { name: "Nguyễn Gia Phúc", fullName: "Nguyễn Gia Phúc", title: "Member", group: "Member", photo: "images/members/2026/cards/quynhon/GiaPhuc.webp" },
  { name: "Nguyễn Lê Nhật", fullName: "Nguyễn Lê Nhật", title: "Member", group: "Member", photo: "images/members/2026/cards/quynhon/LeNhat.webp" },
  { name: "Trần Thanh Thanh", fullName: "Trần Thanh Thanh", title: "Member", group: "Member", photo: "images/members/2026/cards/quynhon/ThanhThanh.webp" },
  { name: "Tiến Lợi", fullName: "Nguyễn Tiến Lợi", title: "Member", group: "Member", photo: "images/members/2026/cards/quynhon/TienLoi.webp" },
  { name: "Trần Bảo Trúc Giang", fullName: "Trần Bảo Trúc Giang", title: "Member", group: "Member", photo: "images/members/2026/cards/quynhon/TrucGiang.webp" },
  { name: "Nguyễn Trung Hiếu", fullName: "Nguyễn Trung Hiếu", title: "Member", group: "Member", photo: "images/members/2026/cards/quynhon/TrungHieu.webp" },
] satisfies MemberProfile[]).sort((first, second) => memberRoleRank(first.title) - memberRoleRank(second.title));

const groupOrder: MemberGroup[] = ["Mentor", "Supporter", "Leadership", "Member"];
const groupLabels: Record<MemberGroup, string> = {
  Mentor: "Mentor",
  Supporter: "Supporter",
  Leadership: "Ban điều hành",
  Member: "Member",
};

const memberPhotos: Partial<Record<RosterYear, Record<string, string>>> = {
  2026: {
    "Việt Phương": "images/members/2026/cards/01.webp",
    "Nguyễn Trần Hạ My": "images/members/2026/cards/02.webp",
    "Phạm Lê Ý Linh": "images/members/2026/cards/03.webp",
    "Vũ Thế Anh": "images/members/2026/cards/04.webp",
    "Huỳnh Quốc Bảo": "images/members/2026/cards/06.webp",
    "Đồng Thành Đạt": "images/members/2026/cards/07.webp",
    "Lê Thùy Dương": "images/members/2026/cards/08.webp",
    "Hoàng Văn Đức Nhân": "images/members/2026/cards/09.webp",
    "Lê Hoàng Phước": "images/members/2026/cards/10.webp",
    "Cao Minh Thư": "images/members/2026/cards/11.webp",
    "Nguyễn Võ Gia Hiếu": "images/members/2026/cards/12.webp",
    "Nguyễn Hoàng Bảo Oanh": "images/members/2026/cards/13.webp",
    "Trần Thu Anh": "images/members/2026/cards/14.webp",
    "Nguyễn Gia Linh": "images/members/2026/cards/15.webp",
    "Lưu Trí Tâm": "images/members/2026/cards/16.webp",
    "Huỳnh Như Ý": "images/members/2026/cards/17.webp",
    "Hoàng Thị Quỳnh Lan": "images/members/2026/cards/18.webp",
    "Huỳnh Thị Trang Tường": "images/members/2026/cards/19.webp",
    "Dương Nguyễn Đông Quân": "images/members/2026/cards/20.webp",
    "Triệu Trần Như Huỳnh": "images/members/2026/cards/21.webp",
    "Nguyễn Đan Huy": "images/members/2026/cards/22.webp",
    "Phạm Thị Thu Hằng": "images/members/2026/cards/23.webp",
    "Võ Khôi Nguyên": "images/members/2026/cards/24.webp",
    "Phou Mảu Quang": "images/members/2026/cards/26.webp",
    "Nguyễn Thanh Nhật Tân": "images/members/2026/cards/27.webp",
    "Trần Nhất Huy": "images/members/2026/cards/28.webp",
    "Vương Nguyễn Hồng Linh": "images/members/2026/cards/29.webp",
    "Trần Thanh Huyền": "images/members/2026/cards/30.webp",
    "Nguyễn Thành Nhân": "images/members/2026/cards/31.webp",
    "Trịnh Hoàng Khang": "images/members/2026/cards/32.webp",
    "Lê Ngọc Trang": "images/members/2026/cards/33.webp",
    "Trần Đức Minh": "images/members/2026/cards/34.webp",
    "Phạm Gia Khiêm": "images/members/2026/cards/36.webp",
    "Trương Thảo Vi": "images/members/2026/cards/37.webp",
  },
};

// 480 px derivatives of the 960 px member card photos (public/images/members/2026/cards/**/480/).
// Cards show them at ~200–330 px; the originals stay for the profile dialog and 2x screens.
function cardSrcSet(photo?: string) {
  const match = photo?.match(/^(.*members\/2026\/cards\/(?:quynhon\/)?)([^/]+\.webp)$/i);
  if (!photo || !match) return undefined;
  const encode = (url: string) => url.replace(/ /g, "%20"); // srcset splits on spaces
  return `${encode(`${match[1]}480/${match[2]}`)} 480w, ${encode(photo)} 960w`;
}

function memberPhoto(year: RosterYear, name: string) {
  return memberPhotos[year]?.[name];
}

function initials(name: string) {
  const parts = String(name ?? "").trim().split(" ");
  return `${parts[parts.length - 2]?.[0] ?? ""}${parts[parts.length - 1]?.[0] ?? ""}`;
}

const avatarTones = ["sage", "sun", "sky", "lilac", "coral", "lime"];

export default function Home({ campus = "hcm" }: { campus?: "hcm" | "quy-nhon" }) {
  const isQuyNhon = campus === "quy-nhon";
  const hcmCampusHref = isQuyNhon ? "../?campus=hcm" : "./?campus=hcm";
  const quyNhonCampusHref = isQuyNhon ? "./" : "./quy-nhon/";
  const assetBase = isQuyNhon ? "../" : "";
  const logoSrc = `${assetBase}images/realm/faerie-emblem-128.webp`;
  const emblemSrc = `${assetBase}images/realm/faerie-emblem-512.webp`;
  const heroRef = useRef<HTMLElement>(null);
  const [tab, setTab] = useState<Tab>("Introduce");
  // Increments on every real view change; keys the one-shot "realm veil" transition.
  const [veil, setVeil] = useState(0);
  const [navSection, setNavSection] = useState<NavSection>("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const year: RosterYear = 2026;
  const [currentMembers, setCurrentMembers] = useState<MemberProfile[]>(isQuyNhon ? roster2026QuyNhon : roster2026);
  const [newsItems, setNewsItems] = useState<FaerieEvent[]>(isQuyNhon ? [...events2026QuyNhon].reverse() : [...events2026].reverse());
  const [archiveYear, setArchiveYear] = useState("2026");
  const [selectedStoryKey, setSelectedStoryKey] = useState<string | null>(null);
  const storyScrollPosition = useRef<number | null>(null);
  const [promoVisible, setPromoVisible] = useState(true);
  const [promoReady, setPromoReady] = useState(false);
  const [promoSettings, setPromoSettings] = useState<PromoSettings | null>(null);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError] = useState(false);
  const [role, setRole] = useState<MemberGroup | "All">("All");
  const [query, setQuery] = useState("");
  const progressRef = useRef<HTMLSpanElement>(null);
  const [selectedMember, setSelectedMember] = useState<MemberProfile | null>(null);
  const closeMemberProfile = useCallback(() => setSelectedMember(null), []);
  const totalMembers = currentMembers.length;
  const hasQuyNhonContent = totalMembers > 0 || newsItems.length > 0;
  const quyNhonFeatureImage = isQuyNhon ? newsItems.flatMap((item) => item.images ?? []).find(Boolean) : undefined;
  const archiveYears = useMemo(() => [...new Set(newsItems.map((story) => story.year))].sort((first, second) => Number(second) - Number(first)), [newsItems]);
  const availableArchiveYears = archiveYears.length ? archiveYears : isQuyNhon ? ["2026"] : [];
  const selectedArchiveYear = archiveYears.includes(archiveYear) ? archiveYear : archiveYears[0] || "2026";
  const archiveStories = useMemo(() => newsItems.filter((story) => story.year === selectedArchiveYear).sort((first, second) => {
    const dateNumber = (story: FaerieEvent) => Number(`${story.year}${story.date.slice(3, 5)}${story.date.slice(0, 2)}`);
    return dateNumber(first) - dateNumber(second);
  }), [newsItems, selectedArchiveYear]);
  const latestStory = archiveStories[archiveStories.length - 1];

  useEffect(() => {
    const syncStoryFromUrl = () => {
      const storyKey = new URL(window.location.href).searchParams.get("story");
      setSelectedStoryKey(storyKey);
      if (storyKey) { setTab("news"); setNavSection("news"); }
      else if (storyScrollPosition.current !== null) {
        const scrollPosition = storyScrollPosition.current;
        window.requestAnimationFrame(() => {
          window.scrollTo(0, scrollPosition);
          storyScrollPosition.current = null;
        });
      }
    };
    syncStoryFromUrl();
    window.addEventListener("popstate", syncStoryFromUrl);
    return () => window.removeEventListener("popstate", syncStoryFromUrl);
  }, []);

  useEffect(() => {
    if (isQuyNhon) return;

    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.has("story")) return;
    if (currentUrl.searchParams.get("campus") === "hcm") {
      try { window.sessionStorage.setItem(MANUAL_CAMPUS_KEY, "hcm"); } catch { /* Storage may be disabled. */ }
      return;
    }

    const quyNhonUrl = new URL("./quy-nhon/", currentUrl);
    let manualChoice: string | null = null;
    let cachedCampus: string | null = null;
    try {
      manualChoice = window.sessionStorage.getItem(MANUAL_CAMPUS_KEY);
      cachedCampus = window.sessionStorage.getItem(IP_CAMPUS_KEY);
    } catch { /* IP routing still works without browser storage. */ }

    if (manualChoice === "hcm") return;
    if (manualChoice === "quy-nhon" || cachedCampus === "quy-nhon") {
      window.location.replace(quyNhonUrl.href);
      return;
    }
    if (cachedCampus === "hcm") return;

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 2500);
    void fetch("https://ipwho.is/?fields=success,city,country_code", {
      signal: controller.signal,
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    }).then((response) => response.ok ? response.json() : null)
      .then((location: unknown) => {
        if (controller.signal.aborted) return;
        const detectedCampus = campusFromIpLocation(location);
        if (!detectedCampus) return;
        try { window.sessionStorage.setItem(IP_CAMPUS_KEY, detectedCampus); } catch { /* Storage may be disabled. */ }
        if (detectedCampus === "quy-nhon") window.location.replace(quyNhonUrl.href);
      })
      .catch(() => { /* Keep TP.HCM as the fallback if lookup fails. */ })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [isQuyNhon]);

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;
    const timeout = window.setTimeout(() => controller.abort(), 90_000);

    const loadMembers = async () => {
      const response = await fetch(`${apiBaseUrl}/api/v1/members?year=2026&campus=${campus}`, { signal: controller.signal });
      if (!response.ok) return;
      const data: { members?: MemberProfile[] } = await response.json();
      if (Array.isArray(data.members) && data.members.every((person) =>
        typeof person.name === "string" && typeof person.title === "string" &&
        ["Mentor", "Supporter", "Leadership", "Member"].includes(person.group))) {
        setCurrentMembers(data.members);
      }
    };

    const loadNews = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/api/v1/news?campus=${campus}`, { signal: controller.signal });
        if (!response.ok) throw new Error("News API unavailable");
        const data: { news?: FaerieEvent[] } = await response.json();
        if (Array.isArray(data.news) && data.news.every((item) =>
          typeof item.date === "string" && typeof item.title === "string" &&
          typeof item.description === "string" && Array.isArray(item.images))) {
          const localEvents = isQuyNhon ? events2026QuyNhon : events2026;
          const apiTitles = new Set(data.news.map((item) => item.title.trim().toLowerCase()));
          const extraLocal = localEvents.filter((item) => !apiTitles.has(item.title.trim().toLowerCase()));
          const combined = [...data.news, ...extraLocal].sort((a, b) => {
            const dateNum = (story: FaerieEvent) => Number(`${story.year || "2026"}${story.date.slice(3, 5)}${story.date.slice(0, 2)}`);
            return dateNum(b) - dateNum(a);
          });
          setNewsItems(combined);
          setNewsError(false);
        } else setNewsError(true);
      } catch {
        if (mounted) setNewsError(true);
      } finally {
        if (mounted) setNewsLoading(false);
      }
    };

    const loadPopup = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/api/v1/popup?campus=${campus}`, { signal: controller.signal });
        if (!response.ok) return;
        const data: { popup?: PromoSettings } = await response.json();
        const popup = data.popup;
        if (mounted && popup && typeof popup.enabled === "boolean" &&
            [popup.title, popup.description, popup.image, popup.facebookUrl].every((value) => typeof value === "string")) {
          setPromoSettings(popup);
        }
      } catch { /* Leave the promotion off when the API is unavailable. */ }
      finally { if (mounted) setPromoReady(true); }
    };

    void Promise.allSettled([loadMembers(), loadNews(), loadPopup()]).finally(() => window.clearTimeout(timeout));
    return () => {
      mounted = false;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [campus]);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || !window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let frame = 0;
    const move = (event: PointerEvent) => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const box = hero.getBoundingClientRect();
        hero.style.setProperty("--px", ((event.clientX - box.left) / box.width - .5).toFixed(3));
        hero.style.setProperty("--py", ((event.clientY - box.top) / box.height - .5).toFixed(3));
      });
    };
    hero.addEventListener("pointermove", move);
    return () => { window.cancelAnimationFrame(frame); hero.removeEventListener("pointermove", move); };
  }, [tab, selectedStoryKey]);

  useEffect(() => {
    document.body.classList.toggle("menu-locked", menuOpen);
    return () => document.body.classList.remove("menu-locked");
  }, [menuOpen]);

  useEffect(() => {
    const closeMenuOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", closeMenuOnEscape);
    return () => window.removeEventListener("keydown", closeMenuOnEscape);
  }, []);

  useEffect(() => {
    let frame = 0;

    const updateProgress = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        if (progressRef.current) {
          progressRef.current.style.transform = `scaleX(${scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0})`;
        }
      });
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [tab, selectedStoryKey]);

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    document.documentElement.classList.add("reveal-ready");
    if (window.matchMedia("(max-width: 760px), (prefers-reduced-motion: reduce)").matches) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6%" },
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [tab, year, role, query, selectedStoryKey]);

  const members = useMemo(
    () =>
      currentMembers
        .map((person, index) => ({ ...person, index }))
        .filter((person) => role === "All" || person.group === role)
        .filter((person) =>
          String(person.name ?? "").toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi")),
        ),
    [currentMembers, role, query],
  );
  const filtersActive = role !== "All" || query.trim() !== "";
  const resetRoster = () => { setRole("All"); setQuery(""); };
  // Unfiltered roster reads like a line-up: guides first, then the board, then members.
  const rosterSections = useMemo(() => {
    if (filtersActive) return [{ key: "results", label: "", people: members }];
    const sections = [
      { key: "guides", label: "Mentor & Supporter", people: members.filter((person) => person.group === "Mentor" || person.group === "Supporter") },
      { key: "board", label: groupLabels.Leadership, people: members.filter((person) => person.group === "Leadership") },
      { key: "crew", label: groupLabels.Member, people: members.filter((person) => person.group === "Member") },
    ];
    return sections.filter((section) => section.people.length);
  }, [filtersActive, members]);

  const selectedStory = newsItems.find((story) => newsStoryKey(story) === selectedStoryKey);
  const promoStory = promoSettings?.enabled
    ? newsItems.find((story) => story.title.trim() === promoSettings.title.trim())
    : undefined;
  const promoEvent = promoStory ?? {
    date: "", year: "2026", title: "Sự kiện Faerie", description: "",
    tag: "FAERIE", location: isQuyNhon ? "Quy Nhơn" : "TP.HCM", tone: "mint", images: [],
  };

  const closeStory = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("story");
    window.history.replaceState(null, "", url);
    setSelectedStoryKey(null);
    const scrollPosition = storyScrollPosition.current;
    if (scrollPosition !== null) {
      window.requestAnimationFrame(() => {
        window.scrollTo(0, scrollPosition);
        storyScrollPosition.current = null;
      });
    }
  };

  const openStory = (story: FaerieEvent) => {
    const key = newsStoryKey(story);
    const url = new URL(window.location.href);
    url.searchParams.set("story", key);
    window.history.pushState(null, "", url);
    storyScrollPosition.current = window.scrollY;
    setSelectedStoryKey(key);
    window.scrollTo(0, 0);
  };

  const switchTab = (nextTab: Tab, section?: "home" | "about" | "stories") => {
    if (selectedStoryKey) {
      const url = new URL(window.location.href);
      url.searchParams.delete("story");
      window.history.replaceState(null, "", url);
      setSelectedStoryKey(null);
      storyScrollPosition.current = null;
    }
    if (nextTab !== tab) setVeil((count) => count + 1);
    setTab(nextTab);
    setMenuOpen(false);
    setNavSection(section ?? (nextTab === "Introduce" ? "home" : nextTab === "top20" ? "members" : nextTab));
    if (section === "about" || section === "stories") {
      window.requestAnimationFrame(() => document.getElementById(section === "about" ? "about" : "events")?.scrollIntoView({ behavior: "smooth" }));
    } else {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      // Move focus to the new view so keyboard and screen-reader users land on it.
      if (nextTab !== tab) window.requestAnimationFrame(() => document.getElementById("noi-dung")?.focus({ preventScroll: true }));
    }
  };

  const rememberCampusChoice = (selectedCampus: "hcm" | "quy-nhon") => {
    try { window.sessionStorage.setItem(MANUAL_CAMPUS_KEY, selectedCampus); }
    catch { /* The explicit HCM link also has a URL fallback. */ }
  };

  const photoFor = (person: MemberProfile) => normalizeAssetUrl(person.photo, isQuyNhon) || (isQuyNhon ? "" : memberPhoto(year, person.name)) || undefined;
  const featuredMembers = currentMembers.map((person, index) => ({ ...person, index })).filter((person) => person.group !== "Member").slice(0, 8);
  const navItems: { label: string; section: NavSection }[] = [
    { label: "Home", section: "home" }, { label: "About", section: "about" }, { label: "Members", section: "members" },
    { label: "Stories", section: "stories" }, { label: "News", section: "news" },
  ];
  const goToSection = (section: NavSection) => {
    if (section === "members" || section === "news") switchTab(section);
    else switchTab("Introduce", section);
  };
  const campusLinks = (
    <>
      <a className={`campus-option${!isQuyNhon ? " active" : ""}`} href={hcmCampusHref} aria-current={!isQuyNhon ? "page" : undefined} onClick={() => rememberCampusChoice("hcm")}>Campus HCM</a>
      <a className={`campus-option${isQuyNhon ? " active" : ""}`} href={quyNhonCampusHref} aria-current={isQuyNhon ? "page" : undefined} onClick={() => rememberCampusChoice("quy-nhon")}>Campus Quy Nhơn</a>
    </>
  );

  return (
    <main className={`app-shell tab-${tab.toLowerCase()}${isQuyNhon ? " campus-quy-nhon" : ""}`}>
      <a className="skip-link" href="#noi-dung">Bỏ qua tới nội dung chính</a>
      <div className="realm-ambient" aria-hidden="true" />
      {veil > 0 && <span key={veil} className="realm-veil" aria-hidden="true" />}
      <header className={`site-header realm-header${menuOpen ? " menu-is-open" : ""}`}>
        <span ref={progressRef} className="site-progress" style={{ transform: "scaleX(0)" }} aria-hidden="true" />
        <button className="brand" onClick={() => switchTab("Introduce", "home")}>
          <span className="sr-only">Về đầu trang </span>
          <span className="brand-mark" aria-hidden="true"><img src={logoSrc} alt="" width={56} height={56} /></span>
          <span className="brand-type">
            <strong>FAERIE</strong>
            <small>BROSIS · FPTU</small>
          </span>
        </button>

        <button className="menu-toggle" type="button" aria-controls="site-main-nav" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? "Đóng" : "Menu"} <span className="menu-toggle-icon" aria-hidden="true"><i /><i /><i /></span>
        </button>
        <nav id="site-main-nav" className={`main-nav ${menuOpen ? "is-open" : ""}`} aria-label="Điều hướng chính">
          <img className="main-nav-emblem" src={emblemSrc} alt="" aria-hidden="true" width={280} height={280} loading="lazy" decoding="async" />
          {navItems.map((item, index) => (
            <button key={item.label} type="button" className={navSection === item.section ? "active" : ""} aria-current={navSection === item.section ? "page" : undefined} onClick={() => goToSection(item.section)}><span className="nav-index" aria-hidden="true">{chapterNumber(index + 1)}</span>{item.label}</button>
          ))}
          <div className="campus-selector campus-selector-mobile" role="group" aria-label="Chọn campus">{campusLinks}</div>
        </nav>

        <div className="campus-selector campus-selector-desktop" role="group" aria-label="Chọn campus">{campusLinks}</div>
      </header>

      <span id="noi-dung" className="content-anchor" tabIndex={-1} />
      {selectedStoryKey ? (
        <NewsStoryPage story={selectedStory} loading={newsLoading} error={newsError} onBack={closeStory} backLabel={tab === "Introduce" ? "Stories" : "News"} isQuyNhon={isQuyNhon} />
      ) : tab === "Introduce" ? (
        <div className="valorant-intro realm-home page-enter">
          {/* ---------- I. Hero: Enter the Realm ---------- */}
          <section className="v-hero realm-hero" aria-labelledby="faerie-hero-title" ref={heroRef}>
            <div className="realm-hero-plate">
              <img
                className="hero-photo"
                src={isQuyNhon ? "../images/events/2026/quynhon/hero/HeroQuyNhon.webp" : "images/events/2026/team-building/TeamBuilding_1.webp"}
                alt={isQuyNhon ? "Các thành viên Faerie Quy Nhơn" : "Các thành viên Faerie cùng nhau trong buổi Team Building ngoài trời"}
                width={isQuyNhon ? 1920 : 1440}
                height={isQuyNhon ? 1278 : 960}
                fetchPriority="high"
              />
            </div>
            <span className="realm-hero-light" aria-hidden="true" />
            <ForestLayers base={assetBase} />
            <MagicalParticles count={18} />
            <div className="realm-hero-layout section-shell">
              <div className="v-hero-copy">
                <p className="realm-kicker hero-step" style={{ "--step": 0 } as CSSProperties}><span className="realm-kicker-index">01</span><span className="realm-kicker-bar" aria-hidden="true" />{isQuyNhon ? "Website chính thức của nhà Faerie · Brosis FPTU Quy Nhơn" : "Website chính thức của nhà Faerie · Brosis FPTU TP.HCM"}</p>
                <h1 id="faerie-hero-title">
                  <span className="hero-eyebrow hero-step" style={{ "--step": 1 } as CSSProperties}>Welcome to</span>
                  <span className="hero-word hero-step" style={{ "--step": 2 } as CSSProperties}>FAERIE</span>
                </h1>
                <p className="hero-motto hero-step" style={{ "--step": 3 } as CSSProperties}><span aria-hidden="true">✦</span> One House. Many Stories. <span aria-hidden="true">✦</span></p>
                <p className="v-hero-lead hero-step" style={{ "--step": 4 } as CSSProperties}>
                  {isQuyNhon
                    ? "Faerie là một mảnh ghép của dự án Brothers & Sisters tại Đại học FPT Quy Nhơn, nơi các anh chị đồng hành, kết nối và hỗ trợ tân sinh viên. Tại đây, bạn có thể tìm hiểu thành viên của nhà, xem các hoạt động nổi bật và đọc những câu chuyện của Faerie Quy Nhơn."
                    : "Faerie là một mảnh ghép của dự án Brothers & Sisters tại Đại học FPT TP.HCM, nơi các anh chị đồng hành, kết nối và hỗ trợ tân sinh viên. Tại đây, bạn có thể tìm hiểu thành viên của nhà, xem các hoạt động nổi bật và đọc những câu chuyện của Faerie."}
                </p>
                <div className="v-actions hero-step" style={{ "--step": 5 } as CSSProperties}>
                  <button type="button" className="fantasy-button" onClick={() => switchTab("members")}>
                    <span>Xem thành viên nhà Faerie</span><b aria-hidden="true">→</b>
                  </button>
                  <button type="button" className="fantasy-button is-ghost" onClick={() => switchTab("Introduce", "stories")}>
                    <span>Xem câu chuyện của Faerie</span><b aria-hidden="true">↓</b>
                  </button>
                </div>
              </div>

              <div className="realm-hero-seal hero-step" style={{ "--step": 2 } as CSSProperties} aria-hidden="true">
                <span className="seal-glow" />
                <RuneCircle />
                <img className="seal-emblem" src={emblemSrc} alt="" width={512} height={512} decoding="async" />
              </div>
            </div>

            <div className="realm-hero-hud section-shell">
              <span className="v-coordinate" aria-hidden="true">{isQuyNhon ? <>13°46&apos;N / 109°14&apos;E</> : <>10°50&apos;N / 106°40&apos;E</>} · {isQuyNhon ? "QUY NHƠN" : "FPTU HCMC"}</span>
              {latestStory && (
                <button type="button" className="v-hero-latest" onClick={() => openStory(latestStory)}>
                  <small>Mới nhất · {latestStory.date.replace(".", "/")}/{latestStory.year}</small>
                  <strong>{latestStory.title}</strong>
                  <span>Đọc câu chuyện <i aria-hidden="true">↗</i></span>
                </button>
              )}
              <span className="realm-scroll-cue" aria-hidden="true"><i />Scroll</span>
            </div>
          </section>

          {/* ---------- II. HUD stats (verified numbers only) ---------- */}
          <section className="v-signal realm-hud" id="mission" aria-label="Những con số của Faerie">
            <div className="v-signal-lead"><RuneIcon kind="hearth" size={22} /> ONE HOUSE. MANY STORIES.</div>
            {isQuyNhon ? <div className="hud-stat"><small>ĐỊA ĐIỂM</small><strong>QN</strong><span>Quy Nhơn</span></div> : <div className="hud-stat"><small>ĐỊA ĐIỂM:</small><strong className="v-signal-location">TP. HCM</strong></div>}
            <div className="hud-stat"><small>THÀNH VIÊN</small><strong>{totalMembers}</strong><span>mảnh ghép</span></div>
            <div className="hud-stat"><small>NĂM {selectedArchiveYear}</small><strong>{archiveStories.length.toString().padStart(2, "0")}</strong><span>câu chuyện</span></div>
          </section>

          {/* ---------- III. House lore ---------- */}
          <section className="v-about realm-lore section-shell" id="about">
            <div className="v-about-visual" aria-label={isQuyNhon ? "Khoảnh khắc của các thành viên Faerie Quy Nhơn" : "Khoảnh khắc của các thành viên Faerie"} data-reveal>
              <figure className="v-photo-main">
                <img
                  src={isQuyNhon ? "../images/events/2026/quynhon/about/AboutQuyNhon.webp" : "images/events/2026/offline/HopOffline_3.webp"}
                  alt={isQuyNhon ? "Thành viên Faerie Quy Nhơn cùng trò chuyện trong buổi họp mặt" : "Thành viên Faerie cùng trò chuyện và vỗ tay trong buổi họp offline"}
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>{isQuyNhon ? "FAERIE QUY NHƠN // 2026" : "FAERIE OFFLINE // 2026"}</figcaption>
              </figure>
              {!isQuyNhon && (
                <figure className="v-photo-inset">
                  <img src="images/events/2026/kickoff-august/KickOff_2.webp" alt="Khoảnh khắc Kick Off Faerie 2026" loading="lazy" decoding="async" />
                </figure>
              )}
              <img className="lore-emblem" src={emblemSrc} alt="" aria-hidden="true" width={132} height={132} loading="lazy" decoding="async" />
            </div>
            <div className="v-about-copy" data-reveal>
              <p className="realm-kicker"><span className="realm-kicker-index">02</span><span className="realm-kicker-bar" aria-hidden="true" />House lore · Our mission</p>
              <h2>KHÔNG CHỈ<br />LÀ NGƯỜI<br /><em>DẪN ĐƯỜNG.</em></h2>
              <p className="v-about-lead">
                {isQuyNhon
                  ? totalMembers ? "Brothers & Sisters (Brosis) là những sinh viên đi trước đồng hành với tân sinh viên. Gặp đội ngũ Faerie Quy Nhơn 2026 và khám phá hành trình của nhà tại đây." : "Brothers & Sisters (Brosis) là những sinh viên đi trước đồng hành với tân sinh viên. Faerie Quy Nhơn 2026 sẽ giới thiệu đội ngũ và hành trình của mình tại đây khi thông tin được cập nhật."
                  : "Brothers & Sisters (Brosis) là những sinh viên đi trước hỗ trợ tân sinh viên trong những ngày đầu tại Đại học FPT TP.HCM. Faerie là một nhà Brosis trong cộng đồng ấy: cùng giải đáp, tham gia hoạt động, học hỏi và xây dựng những kết nối lâu dài."}
              </p>
            </div>
            <ul className="v-values" aria-label="Giá trị của Faerie" data-reveal>
              {([["hearth", "BELONGING", "Một nơi để thuộc về."], ["sprout", "GROWTH", "Cùng nhau tiến bộ."], ["kindness", "KINDNESS", "Tử tế trong mọi kết nối."], ["legacy", "LEGACY", "Tiếp nối điều tốt đẹp."]] as const).map(([rune, name, line], index) => (
                <li key={name}><span className="value-rune"><RuneIcon kind={rune} size={30} /></span><span className="value-index">{chapterNumber(index + 1)}</span><strong>{name}</strong><p>{line}</p></li>
              ))}
            </ul>
          </section>

          {/* ---------- IV. Featured members ---------- */}
          {featuredMembers.length > 0 && (
            <section className="realm-guardians section-shell" aria-labelledby="guardians-title">
              <SectionHeading index="03" kicker="Mentor · Supporter · Ban điều hành" id="guardians-title"
                aside={<button type="button" className="fantasy-button is-ghost" onClick={() => switchTab("members")}><span>Xem toàn bộ {totalMembers} thành viên</span><b aria-hidden="true">→</b></button>}>
                GUARDIANS<br /><em>OF THE HOUSE.</em>
              </SectionHeading>
              <div className="guardian-rail">
                {featuredMembers.map((person, order) => (
                  <ChampionCard key={person.name} person={person} photo={photoFor(person)} order={order} variant="featured" onOpen={() => setSelectedMember(person)} />
                ))}
              </div>
            </section>
          )}

          {/* ---------- V. The Chronicles ---------- */}
          <section className="v-events realm-chronicles section-shell" id="events">
            <div className="v-section-heading realm-heading" data-reveal>
              <div>
                <p className="realm-kicker"><span className="realm-kicker-index">04</span><span className="realm-kicker-bar" aria-hidden="true" />The Chronicles · Hành trình Faerie</p>
                <h2 className="v-story-title">FAERIE<br /><em>STORY {selectedArchiveYear}</em></h2>
              </div>
              <p className="realm-heading-aside">
                {isQuyNhon
                  ? newsItems.length ? "Những câu chuyện và hoạt động mới nhất của Faerie Quy Nhơn 2026 được lưu lại tại đây." : "Hành trình Faerie Quy Nhơn 2026 sẽ được lưu lại ở đây khi những hoạt động đầu tiên được công bố."
                  : "Mỗi câu chuyện là một tọa độ trong hành trình chung - nơi chúng mình gặp gỡ, thử sức và biến những ngày bình thường thành ký ức đáng nhớ."}
              </p>
            </div>

            <div className="story-year-filter" aria-label="Lọc hành trình Faerie theo năm">
              <span>JOURNEY / ARCHIVE</span>
              {availableArchiveYears.map((yearOption) => (
                <button type="button" key={yearOption} className={selectedArchiveYear === yearOption ? "active" : ""} aria-pressed={selectedArchiveYear === yearOption} onClick={() => setArchiveYear(yearOption)}>
                  {yearOption} <small>{newsItems.filter((story) => story.year === yearOption).length.toString().padStart(2, "0")}</small>
                </button>
              ))}
            </div>

            <ol className="v-event-grid chronicle">
              {archiveStories.map((event, index) => (
                <li
                  className={`v-event-card chronicle-chapter ${index % 2 ? "is-right" : "is-left"}`}
                  key={`${event.year}-${event.date}-${event.title}`}
                  data-reveal
                >
                  <span className="chronicle-marker" aria-hidden="true"><RuneIcon kind={(["star", "wing", "sprout", "gate", "hearth", "eye", "legacy", "kindness"] as const)[index % 8]} size={18} /></span>
                  <div className={`v-event-media ${event.tone} ${event.images?.length ? "has-photos" : ""}`}>
                    {event.images?.length ? (
                      <EventPhotoGallery images={event.images.map((src) => normalizeAssetUrl(src, isQuyNhon))} title={event.title} />
                    ) : (
                      <div className="v-event-symbol" aria-hidden="true"><RuneIcon kind="wing" size={72} /></div>
                    )}
                    <span className="v-event-tag">{event.tag}</span>
                  </div>
                  <div className="v-event-copy">
                    <p className="chronicle-chapter-label">Chapter {chapterNumber(index + 1)}</p>
                    <div className="v-event-date"><strong>{event.date.replace(".", "/")}</strong><span>{event.year}</span></div>
                    <h3>{event.title}</h3>
                    <p>{event.description}</p>
                    <small><RuneIcon kind="gate" size={14} /> {event.location}</small>
                    <button type="button" className="v-event-read" onClick={() => openStory(event)}>Xem câu chuyện <span aria-hidden="true">↗</span></button>
                  </div>
                </li>
              ))}
            </ol>
            {isQuyNhon && archiveStories.length === 0 && <div className="campus-empty-state" role="status"><span>STORIES / 00</span><h3>CHƯA CÓ CÂU CHUYỆN.</h3><p>Các hoạt động của Faerie Quy Nhơn 2026 sẽ xuất hiện tại đây.</p></div>}
          </section>

          {/* ---------- VI. New students ---------- */}
          <section className="student-guide section-shell" id="new-students" aria-labelledby="student-guide-title">
            <div className="student-guide-intro" data-reveal>
              <p className="realm-kicker"><span className="realm-kicker-index">05</span><span className="realm-kicker-bar" aria-hidden="true" />Dành cho tân sinh viên</p>
              <h2 id="student-guide-title">BẮT ĐẦU TỪ<br /><em>MỘT LỜI CHÀO.</em></h2>
              <p>{isQuyNhon
                ? "Bạn mới tìm hiểu về Faerie Quy Nhơn? Đây sẽ là nơi bạn gặp các thành viên và theo dõi những hoạt động của nhà. Thông tin sẽ được bổ sung khi sẵn sàng."
                : "Bạn mới đến Đại học FPT TP.HCM? Brosis là những sinh viên đi trước sẵn sàng chia sẻ trải nghiệm và đồng hành trong những ngày đầu. Hãy khám phá câu chuyện của Faerie, gặp các thành viên và kết nối với nhà khi cần hỏi thêm."}</p>
              <div className="student-guide-actions">
                <button type="button" className="fantasy-button" onClick={() => switchTab("members")}><span>Gặp các thành viên</span><b aria-hidden="true">↗</b></button>
                {isQuyNhon ? <button type="button" className="fantasy-button is-ghost" onClick={() => switchTab("news")}><span>Xem News</span><b aria-hidden="true">↗</b></button> : <a className="fantasy-button is-ghost" href="https://www.facebook.com/profile.php?id=61577779404694" target="_blank" rel="noopener noreferrer"><span>Nhắn Faerie trên Facebook</span><b aria-hidden="true">↗</b></a>}
              </div>
            </div>
            <div className="student-faq" aria-label="Câu hỏi thường gặp cho tân sinh viên" data-reveal>
              <h3>HỎI NHANH / FAQ</h3>
              <details><summary>Faerie là gì?</summary><p>{isQuyNhon ? "Faerie Quy Nhơn 2026 là không gian để ghi lại các thành viên và hoạt động của nhà. Nội dung đang chờ được cập nhật." : "Faerie là một nhà Brothers & Sisters tại Đại học FPT TP.HCM, nơi các thế hệ sinh viên kết nối và cùng tham gia hoạt động."}</p></details>
              <details><summary>Brosis có thể đồng hành với mình thế nào?</summary><p>Brosis là những sinh viên đi trước chia sẻ kinh nghiệm, giải đáp thắc mắc và cùng tân sinh viên làm quen với môi trường học tập, sinh hoạt.</p></details>
              <details><summary>Mình xem hoạt động của nhà ở đâu?</summary><p>Vào mục Stories để xem hành trình theo năm; News lưu các bài viết và hình ảnh của từng hoạt động.</p></details>
              <details><summary>Mình liên hệ Faerie bằng cách nào?</summary><p>{isQuyNhon ? "Thông tin liên hệ của Faerie Quy Nhơn sẽ được cập nhật sau." : <>Nhắn qua <a href="https://www.facebook.com/profile.php?id=61577779404694" target="_blank" rel="noopener noreferrer">Facebook Faerie</a> hoặc gửi email đến <a href="mailto:faeriesolace@gmail.com">faeriesolace@gmail.com</a>.</>}</p></details>
            </div>
          </section>

          {/* ---------- VII. Manifesto ---------- */}
          <section className="v-manifesto">
            <img src={isQuyNhon ? "../images/events/2026/quynhon/ra-mat-tsv/RaMatTSV_4.webp" : "images/events/2026/team-building/TeamBuilding_7.webp"} alt={isQuyNhon ? "Tập thể Faerie Quy Nhơn" : "Các thành viên Faerie chụp ảnh cùng nhau tại Team Building 2026"} loading="lazy" decoding="async" />
            <div className="v-manifesto-wash" aria-hidden="true" />
            <MagicalParticles count={10} />
            <div className="v-manifesto-copy section-shell" data-reveal>
              <OrnamentalDivider />
              <p className="realm-kicker"><span className="realm-kicker-index">06</span><span className="realm-kicker-bar" aria-hidden="true" />Ready for the next chapter?</p>
              <blockquote>FAERIE ĐOÀN KẾT<br /><em>CHẤP HẾT GIAN NAN</em></blockquote>
              <button className="fantasy-button" onClick={() => switchTab("members")}>
                <span>Khám phá thành viên</span><b aria-hidden="true">→</b>
              </button>
            </div>
          </section>
        </div>
      ) : tab === "members" ? (
        <div className="members-page tactical-page valorant-members page-enter">
          <section className="members-hero section-shell">
            <MagicalParticles count={16} />
            <div className="members-hero-copy">
              <p className="realm-kicker"><span className="realm-kicker-index">01</span><span className="realm-kicker-bar" aria-hidden="true" />The people behind the magic</p>
              <h1>MEET THE<br /><em>FAERIE FAMILY.</em></h1>
            </div>
            <div className="members-intro" data-reveal>
              <p>
                {isQuyNhon
                  ? totalMembers ? "Gặp những thành viên đang tạo nên câu chuyện Faerie Quy Nhơn 2026." : "Đây sẽ là nơi giới thiệu các thành viên của Faerie Quy Nhơn 2026. Danh sách hiện chưa được cập nhật."
                  : "Mỗi thành viên là một màu sắc riêng, cùng góp lại thành câu chuyện Faerie 2026. Tìm những gương mặt đang đồng hành với ngôi nhà trong năm nay."}
              </p>
              <div className="members-stat hud-stat"><small>THÀNH VIÊN</small><strong>{totalMembers}</strong><span>{isQuyNhon && !totalMembers ? "đang cập nhật" : "members & growing"}</span></div>
              <button className="fantasy-button is-ghost members-top-link" type="button" onClick={() => switchTab("top20")}><span>Khám phá Top 20</span><b aria-hidden="true">↗</b></button>
            </div>
          </section>

          <section className="directory section-shell" aria-labelledby="directory-heading">
            <SectionHeading index="02" kicker="Select your roster" id="directory-heading" className="directory-heading"
              aside={<p>{isQuyNhon && !totalMembers ? "Danh sách Faerie Quy Nhơn 2026 sẽ được cập nhật tại đây." : "Tìm kiếm từng gương mặt, vai trò và câu chuyện của các thành viên Faerie 2026."}</p>}>
              CHOOSE YOUR<br /><em>CREW.</em>
            </SectionHeading>
            <div className="collection-bar" data-reveal>
              <div className="year-picker" role="group" aria-label="Chọn năm">
                <button type="button" className="active" onClick={() => setRole("All")} aria-pressed="true">
                  Member 2026 <span aria-hidden="true">✦</span>
                </button>
              </div>
              <div className="role-filter" role="group" aria-label="Lọc theo vai trò">
                <button type="button" className={role === "All" ? "active" : ""} aria-pressed={role === "All"} onClick={() => setRole("All")}>
                  Tất cả <span>{currentMembers.length}</span>
                </button>
                {groupOrder.map((item) => (
                  <button type="button" key={item} className={role === item ? "active" : ""} aria-pressed={role === item} onClick={() => setRole(item)}>
                    {groupLabels[item]} <span>{currentMembers.filter((person) => person.group === item).length}</span>
                  </button>
                ))}
              </div>
              <label className="search-box">
                <span className="sr-only">Tìm thành viên</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.6" /><path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                <input type="search" placeholder="Tìm thành viên..." value={query} onChange={(event) => setQuery(event.target.value)} />
              </label>
              <div className="roster-summary">
                <span role="status" aria-live="polite">{members.length.toString().padStart(2, "0")} / {currentMembers.length.toString().padStart(2, "0")} kết quả</span>
                {filtersActive && <button type="button" className="roster-reset" onClick={resetRoster}>Xoá bộ lọc <span aria-hidden="true">×</span></button>}
              </div>
            </div>

            <div className="directory-title" data-reveal>
              <h2>Our People <em>{year}</em></h2>
              <span className="ornament-line" aria-hidden="true" />
            </div>

            {members.length > 0 ? (
              <div className="roster">
                {rosterSections.map((section) => (
                  <section key={section.key} className={`roster-section roster-${section.key}`} aria-labelledby={section.label ? `roster-${section.key}` : undefined} aria-label={section.label ? undefined : "Kết quả tìm kiếm"}>
                    {section.label && (
                      <header className="roster-section-head">
                        <h3 id={`roster-${section.key}`}>{section.label}</h3>
                        <span className="ornament-line" aria-hidden="true" />
                        <span>{section.people.length.toString().padStart(2, "0")}</span>
                      </header>
                    )}
                    <div className="member-grid">
                      {section.people.map((person, order) => (
                        <ChampionCard key={`${year}-${person.name}`} person={person} photo={photoFor(person)} order={order} variant={section.key === "guides" ? "featured" : "standard"} onOpen={() => setSelectedMember(person)} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <div className="empty-state"><RuneIcon kind="eye" size={40} /><h3>{isQuyNhon && !totalMembers ? "Chưa có thành viên" : "Chưa tìm thấy thành viên"}</h3><p>{isQuyNhon && !totalMembers ? "Thông tin thành viên Faerie Quy Nhơn 2026 sẽ được bổ sung sau." : "Thử một tên hoặc vai trò khác nhé."}</p>{filtersActive && <button type="button" className="roster-reset" onClick={resetRoster}>Xem lại tất cả thành viên</button>}</div>
            )}
          </section>
        </div>
      ) : tab === "news" ? (
        <div className="news-page tactical-page page-enter">
          <section className="news-hero section-shell">
            {newsItems[0]?.images?.[0] && <img className="news-hero-plate" src={normalizeAssetUrl(newsItems[0].images[0], isQuyNhon)} alt="" aria-hidden="true" decoding="async" />}
            <MagicalParticles count={12} />
            <p className="realm-kicker"><span className="realm-kicker-index">01</span><span className="realm-kicker-bar" aria-hidden="true" />Faerie House · Journal</p>
            <h1>FAERIE<br /><em>NEWS.</em></h1>
            <p>{isQuyNhon ? "Bài viết và hoạt động của Faerie Quy Nhơn 2026 sẽ được đăng tại đây." : "Những hoạt động gần đây của nhà Faerie, từ khoảnh khắc mới nhất trở về ngày đầu tiên."}</p>
            <div className="news-hero-hud">
              <span className="news-total">{newsItems.length.toString().padStart(2, "0")} CÂU CHUYỆN</span>
              <p className="news-sync-status" role="status" aria-live="polite">{newsLoading ? "Đang đồng bộ tin mới từ Faerie…" : newsError ? "Tin mới tạm thời chưa kết nối; đang hiển thị các hoạt động có sẵn." : isQuyNhon && !newsItems.length ? "Chưa có bài đăng." : "Tin tức đã được cập nhật."}</p>
            </div>
          </section>
          <section className="news-feed section-shell" aria-label="Tin tức Faerie">
            {newsItems.map((event, index) => (
              <article className={`news-card${index === 0 ? " is-featured" : ""}`} key={event.id ?? `${event.year}-${event.date}-${event.title}`} data-reveal>
                <a className="news-card-link" href={`?story=${encodeURIComponent(newsStoryKey(event))}`}
                  onClick={(eventClick) => {
                    if (eventClick.metaKey || eventClick.ctrlKey || eventClick.shiftKey || eventClick.altKey) return;
                    eventClick.preventDefault();
                    openStory(event);
                  }}
                  aria-label={`Đọc bài viết ${event.title}`}>
                  <div className="news-card-image">
                    {event.images?.[0] ? (
                      <img src={normalizeAssetUrl(event.images[0], isQuyNhon)} alt={`Faerie — ${event.title}, ${displayDate(event.date, event.year)}`} loading={index < 3 ? "eager" : "lazy"} decoding="async" />
                    ) : (
                      <span className="news-card-image-placeholder"><RuneIcon kind="wing" size={56} /></span>
                    )}
                    <span className="news-card-index" aria-hidden="true">{String(newsItems.length - index).padStart(2, "0")}</span>
                  </div>
                  <div className="news-card-copy">
                    <div className="news-card-meta">
                      <time dateTime={`${event.year}-${event.date.slice(3, 5)}-${event.date.slice(0, 2)}`}>{displayDate(event.date, event.year)}</time>
                      <span>{event.tag}</span>
                    </div>
                    <h2>{event.title}</h2>
                    <p>{event.description}</p>
                    <small>{event.location}</small>
                    <span className="news-card-read">Đọc bài viết <span aria-hidden="true">↗</span></span>
                  </div>
                </a>
              </article>
            ))}
            {isQuyNhon && newsItems.length === 0 && <div className="campus-empty-state" role="status"><span>NEWS / 00</span><h2>CHƯA CÓ BÀI ĐĂNG.</h2><p>News của Faerie Quy Nhơn 2026 sẽ xuất hiện ở đây.</p></div>}
          </section>
        </div>
      ) : (
        <div className="top-page tactical-page valorant-top page-enter">
          <section className="top-hero section-shell">
            <MagicalParticles count={16} />
            <div className="top-hero-copy">
              <p className="realm-kicker"><span className="realm-kicker-index">01</span><span className="realm-kicker-bar" aria-hidden="true" />Faerie outstanding brosis · 2026</p>
              <h1>WHO GONNA BE<br /><em>THE NEXT TOP 20?</em></h1>
              <div className="top-year-tabs" role="tablist" aria-label="Chọn năm bảng thành viên xuất sắc">
                <button type="button" role="tab" aria-selected="true" className="active">
                  <strong>2026</strong>
                  <span>Who&apos;s next?</span>
                </button>
              </div>
              <p>
                {isQuyNhon ? "Danh sách Top 20 của Faerie Quy Nhơn 2026 hiện chưa có thành viên nào." : "Danh sách vẫn đang được viết. Hai mươi vị trí, hai mươi câu chuyện mới — và gương mặt tiếp theo có thể là bạn."}
              </p>
            </div>
            <div className="champion-card champion-card-mystery" data-reveal>
              <RuneCircle className="mystery-seal" />
              <span className="champion-rank">#??</span>
              <div className="champion-avatar mystery-avatar" aria-hidden="true">?</div>
              <small>THE NEXT SPOT IS OPEN</small>
              <h2>WHO&apos;S NEXT?</h2>
              <p>FAERIE · 2026</p>
            </div>
          </section>

          <section className="leaderboard top-2026-teaser section-shell">
            <div className="top-2026-teaser-card" data-reveal>
              <span className="top-2026-index">20 // ?</span>
              <p className="realm-kicker"><span className="realm-kicker-index">02</span><span className="realm-kicker-bar" aria-hidden="true" />Faerie Hall of Fame · 2026</p>
              <h2>WHO GONNA BE<br /><em>THE NEXT TOP 20?</em></h2>
              <p className="top-2026-copy">
                {isQuyNhon ? "Chưa có cái tên nào được chốt cho Faerie Quy Nhơn 2026. Các vị trí sẽ được cập nhật sau." : "Chưa có cái tên nào được chốt. Hành trình 2026 đang diễn ra — cùng tạo dấu ấn để trở thành một trong hai mươi gương mặt tiếp theo của Faerie."}
              </p>
              <div className="top-2026-slots" aria-label="20 vị trí đang chờ những gương mặt nổi bật">
                {Array.from({ length: 20 }, (_, index) => (
                  <span key={index}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="11" width="14" height="10" stroke="currentColor" strokeWidth="1.4" /><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="1.4" /></svg><b>{String(index + 1).padStart(2, "0")}</b></span>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {selectedMember && (
        <MemberProfileDialog
          member={selectedMember}
          photo={photoFor(selectedMember)}
          year={year}
          onDismiss={closeMemberProfile}
        />
      )}

      {promoReady && promoVisible && promoSettings?.enabled === true && (
        <EventPromoDialog
          event={promoEvent}
          settings={promoSettings}
          readLabel={promoStory ? "Xem sự kiện" : "Xem News"}
          onDismiss={() => setPromoVisible(false)}
          onRead={() => {
            setPromoVisible(false);
            if (promoStory) openStory(promoStory);
            else switchTab("news");
          }}
        />
      )}

      <footer className="tactical-footer realm-footer">
        <ForestLayers base={assetBase} className="footer-forest" />
        <div className="realm-footer-inner section-shell">
          <div className="footer-brand">
            <img src={emblemSrc} alt="" width={120} height={120} loading="lazy" decoding="async" />
            <div><strong>FAERIE</strong><span>One House. Many Stories.</span></div>
          </div>
          <nav className="footer-nav" aria-label="Điều hướng chân trang">
            <p>Realm</p>
            {navItems.map((item) => <button key={item.label} type="button" onClick={() => goToSection(item.section)}>{item.label}</button>)}
          </nav>
          <div className="footer-contact">
            <p>Contact // Faerie {isQuyNhon ? "Quy Nhơn" : "TP.HCM"}</p>
            <a href="mailto:faeriesolace@gmail.com">faeriesolace@gmail.com</a>
            <a href="https://www.facebook.com/profile.php?id=61577779404694" target="_blank" rel="noreferrer">Facebook Faerie ↗</a>
            <address>{isQuyNhon ? "Khu đô thị An Phú Thịnh, P. Nhơn Bình, TP. Quy Nhơn, Bình Định" : "Lô E2a-7, Đường D1 Khu Công nghệ cao, P. Long Thạnh Mỹ, TP. Thủ Đức, Ho Chi Minh City, Vietnam"}</address>
          </div>
          <div className="footer-base">
            <p>{isQuyNhon ? <>Brothers &amp; Sisters · FPT University · Quy Nhơn Campus</> : <>Brothers &amp; Sisters · FPT University · TP.HCM Campus</>}</p>
            <p className="footer-note">Made with kindness for every new chapter.</p>
            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Lên đầu trang ↑</button>
          </div>
        </div>
      </footer>
    </main>
  );
}
