import './style.css';
import rawConfig from '../portal.config.json';
import rawPayload from './data/apps.json';
import type { AppItem, AppsPayload, PortalConfig } from './types';

const config = rawConfig as PortalConfig;
const payload = rawPayload as AppsPayload;

const THEME_KEY = 'portal-theme';

let searchQuery = '';
let selectedCategory = 'すべて';

const COVER_GRADIENTS = [
  'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
  'linear-gradient(135deg, #0ea5e9 0%, #10b981 100%)',
  'linear-gradient(135deg, #f97316 0%, #ec4899 100%)',
  'linear-gradient(135deg, #4f46e5 0%, #06b6d4 100%)',
  'linear-gradient(135deg, #14b8a6 0%, #3b82f6 100%)',
  'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
];

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function getInitialTheme(): 'light' | 'dark' {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme: 'light' | 'dark'): void {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.setAttribute('aria-label', theme === 'dark' ? 'ライトモードに切替' : 'ダークモードに切替');
    btn.innerHTML =
      theme === 'dark'
        ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`
        : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
  }
}

function getCategories(apps: AppItem[]): string[] {
  const set = new Set<string>();
  for (const app of apps) {
    if (app.category) set.add(app.category);
  }
  return ['すべて', ...Array.from(set)];
}

function filterApps(apps: AppItem[]): AppItem[] {
  const q = searchQuery.trim().toLowerCase();
  return apps.filter((app) => {
    if (selectedCategory !== 'すべて' && app.category !== selectedCategory) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      app.title,
      app.description,
      app.category,
      app.language,
      ...app.tags,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

function renderCardCover(app: AppItem): string {
  const gradient = COVER_GRADIENTS[hashString(app.id) % COVER_GRADIENTS.length];
  const initial = escapeHtml((app.title.replace(/^Sample:\s*/i, '').trim()[0] || 'A').toUpperCase());
  const langBadge = app.language
    ? `<span class="cover-lang">${escapeHtml(app.language)}</span>`
    : '';
  const featuredBadge = app.featured
    ? `<span class="featured-badge">Featured</span>`
    : '';

  if (app.thumbnail) {
    return `
      <div class="card-cover" style="background: ${gradient}">
        <img src="${escapeHtml(app.thumbnail)}" alt="${escapeHtml(app.title)}" loading="lazy" onerror="this.remove()" />
        ${featuredBadge}
        ${langBadge}
      </div>
    `;
  }

  return `
    <div class="card-cover card-cover--generated" style="background: ${gradient}">
      <span class="cover-monogram" aria-hidden="true">${initial}</span>
      ${featuredBadge}
      ${langBadge}
    </div>
  `;
}

function renderCard(app: AppItem): string {
  const tagsHtml = app.tags
    .slice(0, 4)
    .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
    .join('');

  const demoButton = app.demoUrl
    ? `<a class="btn btn-primary" href="${escapeHtml(app.demoUrl)}" target="_blank" rel="noopener noreferrer">
        <span>アプリを開く</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
      </a>`
    : `<span class="btn btn-disabled" aria-disabled="true">URL未設定</span>`;

  const repoButton = app.repoUrl
    ? `<a class="btn btn-secondary" href="${escapeHtml(app.repoUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(app.title)} のGitHubリポジトリ">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>
        <span>GitHub</span>
      </a>`
    : '';

  const updated = formatDate(app.updatedAt);

  return `
    <article class="app-card">
      ${renderCardCover(app)}
      <div class="card-body">
        <div class="card-meta">
          <span class="category-pill">${escapeHtml(app.category)}</span>
          ${updated ? `<time class="updated-at" datetime="${escapeHtml(app.updatedAt)}">更新: ${updated}</time>` : ''}
        </div>
        <h2 class="card-title">${escapeHtml(app.title)}</h2>
        <p class="card-desc">${escapeHtml(app.description)}</p>
        ${tagsHtml ? `<div class="tag-list">${tagsHtml}</div>` : ''}
        <div class="card-actions">
          ${demoButton}
          ${repoButton}
        </div>
      </div>
    </article>
  `;
}

function renderGrid(): void {
  const gridEl = document.getElementById('apps-grid');
  const countEl = document.getElementById('result-count');
  if (!gridEl || !countEl) return;

  const filtered = filterApps(payload.apps);
  countEl.textContent = `${filtered.length} / ${payload.apps.length} 件のアプリ`;

  if (payload.apps.length === 0) {
    gridEl.innerHTML = `
      <div class="empty-state">
        <h3>公開中のアプリがまだありません</h3>
        <p>
          公開したいGitHubリポジトリに Topic <code>${escapeHtml(config.requiredTopic)}</code> を追加すると、
          次回の同期で自動的にここへ表示されます。
        </p>
      </div>
    `;
    return;
  }

  if (filtered.length === 0) {
    gridEl.innerHTML = `
      <div class="empty-state">
        <h3>条件に一致するアプリが見つかりませんでした</h3>
        <p>検索キーワードやカテゴリを変更してみてください。</p>
      </div>
    `;
    return;
  }

  gridEl.innerHTML = filtered.map(renderCard).join('');
}

function renderFilters(): void {
  const container = document.getElementById('category-filters');
  if (!container) return;

  const categories = getCategories(payload.apps);
  container.innerHTML = categories
    .map((cat) => {
      const active = cat === selectedCategory ? 'is-active' : '';
      return `<button type="button" class="filter-pill ${active}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`;
    })
    .join('');

  container.querySelectorAll<HTMLButtonElement>('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCategory = btn.dataset.category || 'すべて';
      renderFilters();
      renderGrid();
    });
  });
}

function mount(): void {
  document.title = config.siteTitle;

  const appRoot = document.getElementById('app');
  if (!appRoot) return;

  const profileUrl = `https://github.com/${encodeURIComponent(config.githubUsername)}`;
  const syncedDate = formatDate(payload.syncedAt);

  const sampleBanner = payload.isSample
    ? `
      <div class="sample-banner" role="status">
        <strong>サンプル表示中:</strong>
        公開したいGitHubリポジトリに Topic <code>${escapeHtml(config.requiredTopic)}</code> を付けて
        <code>npm run sync</code>（またはGitHub Actions）を実行すると、実際のアプリ一覧に切り替わります。
      </div>
    `
    : '';

  appRoot.innerHTML = `
    <div class="page-shell">
      <header class="site-header">
        <div class="container header-inner">
          <div class="brand">
            <div class="brand-mark" aria-hidden="true">${escapeHtml(config.siteTitle[0] || 'A')}</div>
            <div>
              <h1 class="site-title">${escapeHtml(config.siteTitle)}</h1>
              <p class="site-subtitle">${escapeHtml(config.siteSubtitle)}</p>
            </div>
          </div>
          <div class="header-actions">
            <a class="icon-link" href="${profileUrl}" target="_blank" rel="noopener noreferrer" aria-label="GitHubプロフィール">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>
              <span class="hide-sm">@${escapeHtml(config.githubUsername)}</span>
            </a>
            <button type="button" id="theme-toggle" class="icon-btn" aria-label="テーマ切替"></button>
          </div>
        </div>
      </header>

      <main class="container main-content">
        ${sampleBanner}

        <section class="controls" aria-label="アプリ検索と絞り込み">
          <div class="search-box">
            <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input
              id="search-input"
              type="search"
              placeholder="アプリ名・説明・タグで検索..."
              autocomplete="off"
            />
          </div>
          <div class="controls-row">
            <div id="category-filters" class="filter-pills" role="group" aria-label="カテゴリ絞り込み"></div>
            <div id="result-count" class="result-count"></div>
          </div>
        </section>

        <section id="apps-grid" class="apps-grid" aria-label="アプリ一覧"></section>
      </main>

      <footer class="site-footer">
        <div class="container footer-inner">
          <span>&copy; ${new Date().getFullYear()} ${escapeHtml(config.githubUsername)}</span>
          <span>Hosted on GitHub Pages${syncedDate ? ` ・ 最終同期: ${syncedDate}` : ''}</span>
        </div>
      </footer>
    </div>
  `;

  applyTheme(getInitialTheme());

  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  document.getElementById('search-input')?.addEventListener('input', (event) => {
    searchQuery = (event.target as HTMLInputElement).value;
    renderGrid();
  });

  renderFilters();
  renderGrid();
}

mount();
