"use strict";

const categories = {
  news: { update: "Bản cập nhật", feature: "Tính năng mới", notice: "Thông báo" },
  docs: { account: "Tài khoản", tools: "Công cụ", security: "An toàn thông tin" },
};
const routes = { news: "#tin-moi", docs: "#tai-lieu", biIphoneUpdates: "#phien-ban-bi-iphone" };
const sectionNames = { news: "Tin mới", docs: "Tài liệu và HDSD" };
const docIcons = { account: "user", tools: "grid", security: "shield" };
const icons = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6 6-6-6 6-6"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/>',
  calendar: '<rect x="3.5" y="5.5" width="17" height="15" rx="2"/><path d="M7.5 3v5m9-5v5m-13 2.5h17"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  down: '<path d="M12 4v15m-6-6 6 6 6-6"/>',
  external: '<path d="M14 5h5v5M10 14l9-9M19 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  iphone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 5.5h3M11 18.5h2"/>',
  link: '<path d="m10 13 4-4m-5 7-2 2a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 6a3.5 3.5 0 0 0 5 0l4-4a3.5 3.5 0 0 0-5-5l-2 2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  shield: '<path d="M12 21c4-2 7-5 7-10V6l-7-3-7 3v5c0 5 3 8 7 10Z"/><path d="m9 12 2 2 4-4"/>',
  spark: '<path d="M12 2.5 14.4 9.6 21.5 12l-7.1 2.4-2.4 7.1-2.4-7.1L2.5 12l7.1-2.4L12 2.5Z"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"/>',
};

const main = document.querySelector("main");
const dialog = document.querySelector("#site-search");
const globalQuery = document.querySelector("#global-query");
const globalResults = document.querySelector("#global-results");
const globalStatus = document.querySelector("#global-status");
const searchTrigger = document.querySelector(".search-trigger");
const state = { newsCategory: "all", docsCategory: "all", docsQuery: "" };
const orderedArticles = [...articles].sort((a, b) => {
  const rankA = a.pinRank ?? Number.POSITIVE_INFINITY;
  const rankB = b.pinRank ?? Number.POSITIVE_INFINITY;
  if (rankA !== rankB) return rankA - rankB;
  return b.date.localeCompare(a.date);
});
const news = orderedArticles.filter((article) => article.section === "news");
const docs = orderedArticles.filter((article) => article.section === "docs");
const featuredArticles = news.filter((article) => article.featured);
const featuredList = featuredArticles.length ? featuredArticles : (news[0] ? [news[0]] : []);
const featuredSet = new Set(featuredList);
const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC",
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}

function articleUrl(article) {
  return `#bai-viet/${encodeURIComponent(article.id)}`;
}

function normalize(value) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d").trim();
}

function categoryLabel(article) {
  return categories[article.section][article.category];
}

function matches(article, query) {
  const text = normalize([article.title, article.summary, article.keywords || "", categoryLabel(article)].join(" "));
  return normalize(query).split(/\s+/).every((word) => text.includes(word));
}

function dateLabel(article) {
  return `<time datetime="${escapeHtml(article.date)}">${dateFormat.format(new Date(article.date))}</time>`;
}

function badge(article) {
  if (article.hideCategoryBadge) return "";
  return `<span class="badge badge--${article.category}">${escapeHtml(categoryLabel(article))}</span>`;
}

function cover(article, priority = false) {
  if (!article.image) {
    return `<div class="cover-placeholder" aria-hidden="true">${icon("spark")}</div>`;
  }
  const loading = priority ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<img src="assets/${encodeURIComponent(article.image)}" alt="" decoding="async" ${loading}>`;
}

function filterBar(section, active) {
  const filters = { all: "Tất cả", ...categories[section] };
  return `<div class="filters" role="group" aria-label="Lọc theo chủ đề">
    ${Object.entries(filters).map(([id, label]) => `
      <button class="filter" type="button" data-filter="${id}" aria-pressed="${id === active}">${label}</button>
    `).join("")}
  </div>`;
}

function emptyState(title, detail) {
  return `<div class="empty-state"><strong>${title}</strong><p>${detail}</p></div>`;
}

function biIphoneUpdateKey(itemOrKey) {
  const raw = typeof itemOrKey === "object" && itemOrKey !== null ? (itemOrKey.id || itemOrKey.version) : itemOrKey;
  return String(raw || "").replace(/[^a-zA-Z0-9_-]/g, "-");
}

function biIphoneVersionId(itemOrKey) {
  return `ios-v-${biIphoneUpdateKey(itemOrKey)}`;
}

function biIphoneUpdatesUrl(itemOrKey) {
  const key = itemOrKey ? biIphoneUpdateKey(itemOrKey) : "";
  return key ? `${routes.biIphoneUpdates}?v=${encodeURIComponent(key)}` : routes.biIphoneUpdates;
}

function formatChangeLine(line) {
  return escapeHtml(line).replace(/^(Build [^:]+:)/, "<strong>$1</strong>");
}

function featuredCard(article) {
  const footerImage = article.featuredFooterImage;
  const thumbVariant = article.featuredThumb;
  const isAndroid = article.featuredPlatform === "android";
  const headingId = `featured-title-${escapeHtml(article.id)}`;
  return `<article class="home-panel home-panel--featured${isAndroid ? " home-panel--featured-android" : ""}" aria-labelledby="${headingId}">
    <div class="home-panel-badges">
      <span class="featured-label${isAndroid ? " featured-label--android" : ""}">${icon("spark")} Tin nổi bật</span>
      ${article.featuredBadge ? `<span class="featured-platform-tag featured-platform-tag--${escapeHtml(article.featuredPlatform || "ios")}">${escapeHtml(article.featuredBadge)}</span>` : ""}
      ${article.sample && !article.hideFeaturedSampleLabel ? '<span class="sample-tag">Tin minh họa</span>' : ""}
    </div>
    <h2 id="${headingId}"><a href="${articleUrl(article)}">${escapeHtml(article.title)}</a></h2>
    ${article.summary ? `<p class="home-feature-summary">${escapeHtml(article.summary)}</p>` : ""}
    <div class="home-feature-footer${footerImage || thumbVariant ? " home-feature-footer--with-image" : ""}">
      <div class="home-feature-actions">
        <div class="meta home-feature-meta">${icon("calendar")}${dateLabel(article)} <span aria-hidden="true">·</span> ${article.minutes} phút đọc</div>
        <a class="button ${isAndroid ? "button-android" : "button-primary"} home-feature-button" href="${articleUrl(article)}">Đọc bài viết ${icon("arrow")}</a>
      </div>
      ${thumbVariant ? `
        <a class="home-panel-thumb-link" href="${articleUrl(article)}" tabindex="-1" aria-hidden="true">${panelThumb(thumbVariant)}</a>` : (footerImage ? `
        <a class="home-feature-thumb" href="${articleUrl(article)}" tabindex="-1" aria-hidden="true">
          <img class="featured-footer-image" src="assets/${encodeURIComponent(footerImage.src)}"
            alt="${escapeHtml(footerImage.alt)}" width="${footerImage.width}" height="${footerImage.height}"
            loading="lazy" decoding="async">
        </a>` : "")}
    </div>
  </article>`;
}

function panelThumb(variant) {
  if (variant === "featured-ios") {
    return `<span class="home-panel-thumb home-panel-thumb--featured-ios">
      <svg class="home-panel-thumb-bg" viewBox="0 0 120 58" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="thumbFeatIosLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#e2e8ff"/>
            <stop offset="100%" stop-color="#c6d7ff"/>
          </linearGradient>
          <linearGradient id="thumbFeatIosRight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#d8f3ff"/>
            <stop offset="100%" stop-color="#b9d8ff"/>
          </linearGradient>
        </defs>
        <rect width="120" height="58" fill="url(#thumbFeatIosRight)"/>
        <polygon points="0,0 65,0 55,58 0,58" fill="url(#thumbFeatIosLeft)"/>
        <line x1="65" y1="0" x2="55" y2="58" stroke="#ffffff" stroke-opacity="0.65" stroke-width="1"/>
      </svg>
      <span class="home-panel-thumb-grid">
        <span class="home-panel-emblem">
          <span class="home-emblem-squircle home-emblem-squircle--apple">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z"/>
            </svg>
          </span>
          <span class="home-emblem-label">iPhone</span>
        </span>
        <span class="home-panel-emblem">
          <span class="home-emblem-squircle home-emblem-squircle--indigo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 3v12m0 0-4-4m4 4 4-4"/>
              <path d="M5 19h14"/>
            </svg>
          </span>
          <span class="home-emblem-label">TestFlight</span>
        </span>
      </span>
    </span>`;
  }
  if (variant === "featured-android") {
    return `<span class="home-panel-thumb home-panel-thumb--featured-android">
      <svg class="home-panel-thumb-bg" viewBox="0 0 120 58" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="thumbFeatAndLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#d2fae8"/>
            <stop offset="100%" stop-color="#a7f3d0"/>
          </linearGradient>
          <linearGradient id="thumbFeatAndRight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#d9f5ff"/>
            <stop offset="100%" stop-color="#bae6fd"/>
          </linearGradient>
        </defs>
        <rect width="120" height="58" fill="url(#thumbFeatAndRight)"/>
        <polygon points="0,0 65,0 55,58 0,58" fill="url(#thumbFeatAndLeft)"/>
        <line x1="65" y1="0" x2="55" y2="58" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1"/>
      </svg>
      <span class="home-panel-thumb-grid">
        <span class="home-panel-emblem">
          <span class="home-emblem-squircle home-emblem-squircle--android">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M17.523 15.341a.857.857 0 1 1 .001-1.715.857.857 0 0 1-.001 1.715Zm-11.046 0a.857.857 0 1 1 .001-1.715.857.857 0 0 1-.001 1.715Zm11.405-6.02 1.997-3.459a.416.416 0 0 0-.721-.416l-2.022 3.503A12.14 12.14 0 0 0 12 8.018c-1.852 0-3.597.338-5.136.931L4.842 5.446a.416.416 0 0 0-.721.416l1.997 3.459C2.688 11.186.435 14.66.24 18.75h23.52c-.195-4.09-2.448-7.564-5.878-9.429Z"/>
            </svg>
          </span>
          <span class="home-emblem-label">Android</span>
        </span>
        <span class="home-panel-emblem">
          <span class="home-emblem-squircle home-emblem-squircle--teal">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M5 3.8v16.4c0 .7.8 1.1 1.4.7l13.2-8.2c.6-.3.6-1.1 0-1.4L6.4 3.1C5.8 2.7 5 3.1 5 3.8Z"/>
            </svg>
          </span>
          <span class="home-emblem-label">CH Play</span>
        </span>
      </span>
    </span>`;
  }
  if (variant === "news") {
    return `<span class="home-panel-thumb home-panel-thumb--news">
      <svg class="home-panel-thumb-bg" viewBox="0 0 120 58" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="thumbNewsLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#d2f7ea"/>
            <stop offset="100%" stop-color="#c3dfff"/>
          </linearGradient>
          <linearGradient id="thumbNewsRight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#e0e7ff"/>
            <stop offset="100%" stop-color="#bfd2ff"/>
          </linearGradient>
        </defs>
        <rect width="120" height="58" fill="url(#thumbNewsRight)"/>
        <polygon points="0,0 65,0 55,58 0,58" fill="url(#thumbNewsLeft)"/>
        <line x1="65" y1="0" x2="55" y2="58" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1"/>
      </svg>
      <span class="home-panel-thumb-grid">
        <span class="home-panel-emblem">
          <span class="home-emblem-squircle home-emblem-squircle--white">
            <img src="assets/hrp-logo.webp" alt="" width="24" height="15" decoding="async">
          </span>
          <span class="home-emblem-label">HRP</span>
        </span>
        <span class="home-panel-emblem">
          <span class="home-emblem-squircle home-emblem-squircle--indigo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11Z"/>
              <path d="M8 9h8M8 13h5M8 17h3"/>
            </svg>
            <i class="home-emblem-dot" aria-hidden="true"></i>
          </span>
          <span class="home-emblem-label">TIN MỚI</span>
        </span>
      </span>
    </span>`;
  }
  return `<span class="home-panel-thumb home-panel-thumb--ios">
    <svg class="home-panel-thumb-bg" viewBox="0 0 120 58" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="thumbIosLeft" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#dcf5ff"/>
          <stop offset="100%" stop-color="#c3dcff"/>
        </linearGradient>
        <linearGradient id="thumbIosRight" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#d2f7ee"/>
          <stop offset="100%" stop-color="#bdd7ff"/>
        </linearGradient>
      </defs>
      <rect width="120" height="58" fill="url(#thumbIosRight)"/>
      <polygon points="0,0 65,0 55,58 0,58" fill="url(#thumbIosLeft)"/>
      <line x1="65" y1="0" x2="55" y2="58" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1"/>
    </svg>
    <span class="home-panel-thumb-grid">
      <span class="home-panel-emblem">
        <span class="home-emblem-squircle home-emblem-squircle--apple">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z"/>
          </svg>
        </span>
        <span class="home-emblem-label">iPhone</span>
      </span>
      <span class="home-panel-emblem">
        <span class="home-emblem-squircle home-emblem-squircle--white">
          <img src="assets/hrp-logo.webp" alt="" width="24" height="15" decoding="async">
          <i class="home-emblem-up" aria-hidden="true">
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 9.5v-7M3 5.2 6 2.2l3 3"/>
            </svg>
          </i>
        </span>
        <span class="home-emblem-label">HRP BI</span>
      </span>
    </span>
  </span>`;
}

function latestNewsPanel() {
  const latestNews = news.filter((item) => !featuredSet.has(item)).slice(0, 3);
  return `<section class="home-panel home-panel--latest" aria-labelledby="featured-latest-title">
    <div class="home-panel-badges">
      <h2 class="featured-label" id="featured-latest-title">${icon("spark")} Tin mới đăng</h2>
    </div>
    <div class="featured-latest-list">
      ${latestNews.length ? latestNews.map((item, index) => `
        <a class="featured-latest-item" href="${articleUrl(item)}">
          <span class="featured-latest-index">${String(index + 1).padStart(2, "0")}</span>
          <span class="featured-latest-copy"><span class="featured-latest-meta">${item.hideCategoryBadge ? "" : `${escapeHtml(categoryLabel(item))} · `}${dateLabel(item)}</span><strong>${escapeHtml(item.title)}</strong></span>
          ${icon("chevron")}
        </a>`).join("") : '<p class="featured-latest-empty">Chưa có tin mới đăng.</p>'}
    </div>
    <div class="home-panel-footer-bar">
      <a class="home-panel-more" href="#tin-moi" data-scroll-news>Xem tất cả tin mới ${icon("arrow")}</a>
      <a class="home-panel-thumb-link" href="#tin-moi" data-scroll-news tabindex="-1" aria-hidden="true">${panelThumb("news")}</a>
    </div>
  </section>`;
}

function biIphoneUpdatesPanel() {
  const appInfo = typeof biIphoneApp !== "undefined" ? biIphoneApp : { updates: [], testflightUrl: "" };
  const updates = appInfo.updates.slice(0, 3);
  const moreLabel = appInfo.updates.length > 3
    ? `Xem tất cả ${appInfo.updates.length} bản cập nhật`
    : "Xem chi tiết phiên bản";
  return `<section class="home-panel home-panel--ios" aria-labelledby="ios-updates-title">
    <div class="home-panel-badges">
      <h2 class="featured-label" id="ios-updates-title">${icon("spark")} Các Phiên Bản Update App BI trên iPhone</h2>
    </div>
    <div class="featured-latest-list">
      ${updates.length ? updates.map((item) => {
        const statusPrefix = item.status
          ? `<em class="ios-open-tag">${escapeHtml(item.pr ? `${item.pr} · ${item.status}` : item.status)}</em> · `
          : `${item.latest ? '<em class="ios-latest-tag">Mới nhất</em> · ' : ""}${item.pr ? `${escapeHtml(item.pr)} · ` : ""}`;
        return `
        <a class="featured-latest-item ios-update-item" href="${biIphoneUpdatesUrl(item)}">
          <span class="ios-version-pill${item.latest ? " ios-version-pill--latest" : ""}">v${escapeHtml(item.version)}</span>
          <span class="featured-latest-copy">
            <span class="featured-latest-meta">${statusPrefix}Build ${escapeHtml(item.build)} · ${dateLabel(item)}</span>
            <strong>${escapeHtml(item.summary)}</strong>
          </span>
          ${icon("chevron")}
        </a>`;
      }).join("") : '<p class="featured-latest-empty">Chưa có thông tin phiên bản.</p>'}
    </div>
    <div class="home-panel-footer-bar">
      <a class="home-panel-more" href="${biIphoneUpdatesUrl()}">${moreLabel} ${icon("arrow")}</a>
      <a class="home-panel-thumb-link" href="${biIphoneUpdatesUrl()}" tabindex="-1" aria-hidden="true">${panelThumb("ios")}</a>
    </div>
  </section>`;
}

function newsCard(article) {
  return `<article class="news-card">
    <a class="card-link" href="${articleUrl(article)}">
      <div class="card-image">${cover(article)}</div>
      <div class="card-body">
        <div class="card-meta">${badge(article)} ${dateLabel(article)}${article.sample ? '<span class="sr-only">Tin minh họa</span>' : ""}</div>
        <h3>${escapeHtml(article.title)}</h3>
        ${article.summary ? `<p>${escapeHtml(article.summary)}</p>` : ""}
        <span class="card-action" aria-hidden="true">Đọc tiếp ${icon("arrow")}</span>
      </div>
    </a>
  </article>`;
}

function updateNews() {
  const visible = news.filter((article) =>
    !featuredSet.has(article) && (state.newsCategory === "all" || article.category === state.newsCategory));
  document.querySelector("#news-results").innerHTML = visible.length
    ? visible.map(newsCard).join("")
    : emptyState("Chưa có bài viết", "Hãy chọn một chủ đề khác để xem tin.");
  document.querySelector("#news-status").textContent = `${visible.length} bài viết`;
}

function renderNews() {
  main.innerHTML = `
    <section class="intro" aria-labelledby="page-title">
      <h1 class="sr-only" id="page-title" tabindex="-1">Bản tin IT</h1>
      <span class="intro-eyebrow"><span class="intro-dot" aria-hidden="true"></span> Cổng thông tin nội bộ · HR Partner</span>
      <p>Theo dõi các bản cập nhật, tính năng mới và thông báo từ phòng IT.</p>
    </section>
    <section class="home-highlights" aria-label="Tin nổi bật, tin mới đăng và phiên bản App BI trên iPhone">
      ${featuredList.map(featuredCard).join("")}
      ${latestNewsPanel()}
      ${biIphoneUpdatesPanel()}
    </section>
    <section class="news-section" aria-labelledby="news-title">
      <div class="section-head">
        <div><h2 id="news-title" tabindex="-1">Tin mới</h2>${news.some((article) => article.sample) ? "<p>Có bài viết minh họa</p>" : ""}</div>
        ${filterBar("news", state.newsCategory)}
      </div>
      <p class="sr-only" id="news-status" role="status"></p>
      <div class="news-grid" id="news-results"></div>
    </section>
    <aside class="library-callout">
      <span class="callout-icon">${icon("book")}</span>
      <div><h2>Tài liệu và HDSD</h2><p>Tra cứu hướng dẫn về tài khoản, công cụ và an toàn thông tin.</p></div>
      <a class="button button-secondary" href="#tai-lieu">Mở kho tài liệu ${icon("arrow")}</a>
    </aside>`;
  updateNews();
}

function docCard(article) {
  return `<li>
    <a class="doc-card" href="${articleUrl(article)}">
      <span class="doc-icon doc-icon--${article.category}">${icon(docIcons[article.category])}</span>
      <div class="doc-card-copy">
        <h3>${escapeHtml(article.title)}</h3>
        <p>${escapeHtml(article.summary)}</p>
        <span class="doc-card-meta">${escapeHtml(categoryLabel(article))} <span aria-hidden="true">·</span> ${article.minutes} phút đọc</span>
      </div>
      <span class="doc-arrow">${icon("chevron")}</span>
    </a>
  </li>`;
}

function updateDocs() {
  const visible = docs.filter((article) =>
    (state.docsCategory === "all" || article.category === state.docsCategory) && matches(article, state.docsQuery));
  document.querySelector("#docs-status").textContent = `${visible.length} tài liệu`;
  document.querySelector("#docs-empty").hidden = visible.length > 0;
  document.querySelector("#docs-results").innerHTML = visible.map(docCard).join("");
}

function renderDocs() {
  main.innerHTML = `
    <section class="docs-hero" aria-labelledby="page-title">
      <div class="callout-icon">${icon("book")}</div>
      <h1 id="page-title" tabindex="-1">Tài liệu và HDSD</h1>
      <p>Tra cứu hướng dẫn sử dụng các công cụ và dịch vụ IT.</p>
      <div class="search-field">
        ${icon("search")}
        <label class="sr-only" for="docs-query">Tìm trong tài liệu</label>
        <input class="search-input" type="search" id="docs-query" placeholder="Tìm theo tên hoặc chủ đề…" autocomplete="off" value="${escapeHtml(state.docsQuery)}">
      </div>
    </section>
    <section class="docs-section" aria-labelledby="docs-title">
      <div class="section-head">
        <div><h2 id="docs-title">Kho tài liệu</h2><p><span id="docs-status" role="status"></span>${docs.some((article) => article.sample) ? " · Có tài liệu minh họa" : ""}</p></div>
        ${filterBar("docs", state.docsCategory)}
      </div>
      <ul class="docs-list" id="docs-results"></ul>
      <div id="docs-empty" hidden>${emptyState("Không tìm thấy tài liệu", "Thử từ khóa khác hoặc chọn Tất cả.")}</div>
    </section>`;
  updateDocs();
}

function renderArticle(article) {
  const name = sectionNames[article.section];
  const quickJump = article.quickJump;
  const related = orderedArticles.filter((item) => item.section === article.section && item !== article);
  const relevant = related.filter((item) => item.category === article.category);
  const others = related.filter((item) => item.category !== article.category);
  const suggestions = [...relevant, ...others].slice(0, 2);
  main.innerHTML = `
    <div class="reading-page${article.compactReadingLayout ? " reading-page--compact" : ""}${article.wideReadingLayout ? " reading-page--wide" : ""}">
      <a class="back-link" href="${routes[article.section]}">${icon("back")} Quay lại ${name}</a>
      <article class="article">
        <div class="article-heading">
          ${article.hideCategoryBadge ? "" : badge(article)}
          <h1 id="page-title" tabindex="-1">${escapeHtml(article.title)}</h1>
          ${article.summary && !article.hideArticleSummary ? `<p class="article-summary">${escapeHtml(article.summary)}</p>` : ""}
          <div class="article-info">
            <span class="meta">${icon("calendar")} ${dateLabel(article)}</span>
            <span class="meta">${icon("clock")} ${article.minutes} phút đọc</span>
            ${quickJump && !article.hideHeaderJump
    ? `<a class="copy-button article-jump-link" href="${articleUrl(article)}?jump=${encodeURIComponent(quickJump.target)}">${icon("down")} ${escapeHtml(quickJump.label)}</a>`
    : ""}
            <button class="copy-button" type="button" data-copy>${icon("link")} Sao chép liên kết</button>
          </div>
          <p class="sr-only" id="copy-status" role="status"></p>
        </div>
        <div class="article-body">${article.body}</div>
      </article>
      ${suggestions.length ? `<section class="related"><h2>Bài viết liên quan</h2><ul>${suggestions.map((item) =>
        `<li><a href="${articleUrl(item)}">${escapeHtml(item.title)} ${icon("arrow")}</a></li>`).join("")}</ul></section>` : ""}
    </div>`;
}

function renderBiIphoneUpdates(activeKey) {
  const appInfo = typeof biIphoneApp !== "undefined" ? biIphoneApp : { updates: [], testflightUrl: "", guideArticleId: "" };
  const guideArticle = orderedArticles.find((item) => item.id === appInfo.guideArticleId);
  main.innerHTML = `
    <div class="reading-page">
      <a class="back-link" href="${routes.news}">${icon("back")} Quay lại Tin mới</a>
      <article class="article ios-releases-article">
        <div class="article-heading">
          <span class="badge badge--update">iPhone · TestFlight</span>
          <h1 id="page-title" tabindex="-1">Các Phiên Bản Update App BI trên iPhone</h1>
          <p class="article-summary">Theo dõi lịch sử phiên bản và nội dung cập nhật ứng dụng <strong>${escapeHtml(appInfo.name || "HRP BI")}</strong> trên iPhone. Khi có bản mới, bạn chỉ cần mở <strong>TestFlight</strong> và nhấn <strong>Cập nhật</strong> (Update) mà không bị mất dữ liệu.</p>
          <div class="ios-releases-actions">
            ${appInfo.testflightUrl ? `<a class="button button-primary" href="${escapeHtml(appInfo.testflightUrl)}" target="_blank" rel="noopener noreferrer">Mở trong TestFlight ${icon("external")}</a>` : ""}
            ${guideArticle ? `<a class="button button-secondary" href="${articleUrl(guideArticle)}">Hướng dẫn cài đặt &amp; cập nhật ${icon("arrow")}</a>` : ""}
            <button class="copy-button" type="button" data-copy>${icon("link")} Sao chép liên kết</button>
          </div>
          <p class="sr-only" id="copy-status" role="status"></p>
        </div>
        <div class="article-body">
          <div class="ios-release-list">
            ${appInfo.updates.map((item) => {
              const key = biIphoneUpdateKey(item);
              const isActive = activeKey && (key === activeKey || item.version === activeKey);
              const versionTitle = item.versionDetail || `Phiên bản ${item.version} (Build ${item.build})`;
              return `
              <section class="ios-release-card${isActive ? " ios-release-card--active" : ""}" id="${biIphoneVersionId(item)}" tabindex="-1">
                <div class="ios-release-head">
                  <div class="ios-release-badges">
                    ${item.pr ? `<span class="ios-pr-badge">${escapeHtml(item.pr)}</span>` : ""}
                    ${item.status ? `<span class="ios-open-badge">${escapeHtml(item.status)}</span>` : ""}
                    <span class="ios-version-pill${item.latest ? " ios-version-pill--latest" : ""}">${escapeHtml(versionTitle)}</span>
                    ${item.release ? `<span class="ios-build-label">${escapeHtml(item.release)}</span>` : ""}
                    ${item.latest ? '<span class="ios-latest-badge">Mới nhất</span>' : ""}
                    ${item.sample ? '<span class="sample-tag">Nội dung minh họa</span>' : ""}
                  </div>
                  <span class="meta">${item.timeLabel ? `${icon("clock")} ${escapeHtml(item.timeLabel)}` : `${icon("calendar")} ${dateLabel(item)}`}</span>
                </div>
                ${item.summary ? `<p class="ios-release-summary"><strong>${escapeHtml(item.summary)}</strong></p>` : ""}
                ${item.changes?.length ? `<ul>${item.changes.map((line) => `<li>${formatChangeLine(line)}</li>`).join("")}</ul>` : ""}
              </section>`;
            }).join("")}
          </div>
          <section class="bi-guide-panel ios-release-guide-box">
            <div class="bi-guide-pair bi-guide-update ios-release-guide-pair">
              <div class="bi-guide-copy">
                <h2>Cách cập nhật nhanh trên iPhone</h2>
                <p>Bản thử nghiệm trên TestFlight có thời hạn sử dụng trong <strong>90 ngày</strong>. Khi có phiên bản mới trong danh sách trên, bạn mở ứng dụng <strong>TestFlight</strong> trên iPhone và nhấn <strong>Cập nhật</strong> bên cạnh <strong>HRP BI</strong> để nâng cấp ngay.</p>
              </div>
              <img class="article-install-screenshot" src="assets/hrp-bi-update.png" alt="Màn hình HRP BI trên TestFlight với nút Cập nhật" width="677" height="871" loading="lazy" decoding="async">
            </div>
          </section>
        </div>
      </article>
    </div>`;
}

function renderNotFound() {
  main.innerHTML = `<div class="missing-page">
    <h1 id="page-title" tabindex="-1">Không tìm thấy bài viết</h1>
    <p>Bài viết có thể đã được chuyển hoặc liên kết chưa chính xác.</p>
    <a class="button button-primary" href="#tin-moi">Về trang tin ${icon("arrow")}</a>
  </div>`;
}

function renderRoute(moveFocus = false) {
  const hash = window.location.hash;
  const [routeHash, hashQuery = ""] = hash.split("?", 2);
  const hashParams = new URLSearchParams(hashQuery);
  let section;
  let article;
  const isIosUpdates = routeHash === routes.biIphoneUpdates;
  if (routeHash.startsWith("#bai-viet/")) {
    if (routeHash === "#bai-viet/cong-ho-tro-it" && hashParams.get("jump") === "bi-guide-android") {
      article = orderedArticles.find((item) => item.id === "cai-dat-app-bi-android");
    } else {
      article = orderedArticles.find((item) => articleUrl(item) === routeHash || item.aliases?.some((alias) => `#bai-viet/${encodeURIComponent(alias)}` === routeHash));
    }
    section = article?.section;
    if (article) renderArticle(article);
    else renderNotFound();
  } else if (isIosUpdates) {
    section = "news";
    renderBiIphoneUpdates(hashParams.get("v"));
  } else if (routeHash === routes.docs) {
    section = "docs";
    renderDocs();
  } else {
    section = "news";
    renderNews();
  }

  const isSubpage = Boolean(article || isIosUpdates);
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === section) link.setAttribute("aria-current", isSubpage ? "location" : "page");
    else link.removeAttribute("aria-current");
  });
  const heading = document.querySelector("#page-title");
  document.title = section === "news" && !isSubpage ? "Bản tin IT" : `${heading.textContent} | Bản tin IT`;
  const jumpParam = hashParams.get("jump");
  const articleJump = article && jumpParam && (article.quickJump?.target === jumpParam || article.jumpTargets?.includes(jumpParam)) ? jumpParam : null;
  const versionJump = isIosUpdates && hashParams.get("v") ? biIphoneVersionId(hashParams.get("v")) : null;
  const jumpTarget = articleJump || versionJump;
  if (moveFocus && !jumpTarget) {
    window.scrollTo(0, 0);
    heading.focus({ preventScroll: true });
  }
  if (jumpTarget) {
    requestAnimationFrame(() => {
      const target = document.getElementById(jumpTarget);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
      target?.focus({ preventScroll: true });
    });
  }
}

function updateGlobalSearch() {
  const query = globalQuery.value;
  const visible = query.trim() ? orderedArticles.filter((article) => matches(article, query)) : orderedArticles.slice(0, 5);
  const iosSearchText = normalize([
    "Các Phiên Bản Update App BI trên iPhone TestFlight iOS",
    ...(typeof biIphoneApp !== "undefined"
      ? biIphoneApp.updates.map((u) => [u.pr, u.status, u.version, u.versionDetail, u.build, u.release, u.summary, ...(u.changes || [])].join(" "))
      : []),
  ].join(" "));
  const matchIosUpdates = query.trim() && normalize(query).split(/\s+/).every((word) => iosSearchText.includes(word));
  const totalCount = visible.length + (matchIosUpdates ? 1 : 0);
  globalStatus.textContent = query.trim()
    ? (totalCount ? `${totalCount} kết quả` : "Không tìm thấy bài viết. Hãy thử từ khóa khác.")
    : "Bài viết gần đây";
  const iosItem = matchIosUpdates ? `<li>
    <a href="${routes.biIphoneUpdates}">
      <span><small>Tin mới · iPhone TestFlight</small><strong>Các Phiên Bản Update App BI trên iPhone</strong></span>
      ${icon("chevron")}
    </a>
  </li>` : "";
  globalResults.innerHTML = iosItem + visible.map((article) => `<li>
    <a href="${articleUrl(article)}">
      <span><small>${sectionNames[article.section]}${article.hideCategoryBadge ? "" : ` · ${escapeHtml(categoryLabel(article))}`}</small><strong>${escapeHtml(article.title)}</strong></span>
      ${icon("chevron")}
    </a>
  </li>`).join("");
}

function openSearch() {
  if (dialog.open) return;
  globalQuery.value = "";
  updateGlobalSearch();
  dialog.showModal();
  globalQuery.focus();
}

async function copyLink(button) {
  const status = document.querySelector("#copy-status");
  try {
    await navigator.clipboard.writeText(window.location.href);
    button.innerHTML = `${icon("link")} Đã sao chép`;
    status.textContent = "Đã sao chép liên kết bài viết.";
  } catch {
    button.innerHTML = `${icon("link")} Sao chép từ thanh địa chỉ`;
    status.textContent = "Hãy sao chép địa chỉ trên thanh trình duyệt.";
  }
}

main.addEventListener("click", (event) => {
  const filter = event.target.closest("[data-filter]");
  if (filter) {
    const section = window.location.hash === routes.docs ? "docs" : "news";
    state[`${section}Category`] = filter.dataset.filter;
    filter.parentElement.querySelectorAll("button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button === filter));
    });
    if (section === "docs") updateDocs();
    else updateNews();
  }
  const scrollNews = event.target.closest("[data-scroll-news]");
  if (scrollNews) {
    const newsHeading = document.getElementById("news-title");
    if (newsHeading) {
      event.preventDefault();
      newsHeading.scrollIntoView({ behavior: "smooth", block: "start" });
      newsHeading.focus({ preventScroll: true });
    }
  }
  const jumpButton = event.target.closest("[data-jump-target]");
  if (jumpButton) {
    const target = document.getElementById(jumpButton.dataset.jumpTarget);
    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      target.focus({ preventScroll: true });
    }
  }
  const copy = event.target.closest("[data-copy]");
  if (copy) copyLink(copy);

  const videoToggle = event.target.closest(".bi-guide-video-toggle");
  if (videoToggle) {
    const expanded = videoToggle.getAttribute("aria-expanded") === "true";
    videoToggle.setAttribute("aria-expanded", String(!expanded));
    if (expanded) {
      const player = videoToggle.nextElementSibling.querySelector("iframe");
      player.src = player.src;
    }
  }
});

main.addEventListener("input", (event) => {
  if (event.target.id !== "docs-query") return;
  state.docsQuery = event.target.value;
  updateDocs();
});

document.querySelector(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  main.focus();
});

searchTrigger.addEventListener("click", openSearch);
globalQuery.addEventListener("input", updateGlobalSearch);
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
  const link = event.target.closest(".search-results a");
  if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    dialog.close();
    if (link.hash === window.location.hash) transitionRoute(true);
  }
});

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    openSearch();
  }
});

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function transitionRoute(moveFocus = false) {
  if (document.startViewTransition && !reducedMotion.matches) {
    document.startViewTransition(() => renderRoute(moveFocus));
  } else {
    renderRoute(moveFocus);
  }
}

window.addEventListener("hashchange", () => transitionRoute(true));
renderRoute();
