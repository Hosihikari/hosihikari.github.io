<script>
  import { onMount, tick } from 'svelte';
  import { animate } from 'motion/mini';

  /**
   * The official index is a plain static tree served through jsDelivr instead
   * of GitHub raw. The catalog is derived data, so a failed or stale read only
   * affects this page, never a client resolution. A detail view is the same
   * page with `?sei=<name>`; it needs no route rebuild.
   */
  const INDEX = 'https://cdn.jsdelivr.net/gh/Hosihikari/SeiIndex@main';
  const INDEX_PAGE = 'https://github.com/Hosihikari/SeiIndex';

  const strings = {
    en: {
      search: 'Search',
      searchPlaceholder: 'Search sei…',
      searchHint: 'Press / to search',
      filters: 'Filters',
      tag: 'Tags',
      license: 'Licences',
      filterTags: 'Filter tags',
      all: 'All',
      showFilters: 'Filters',
      sort: 'Sort by:',
      sortBest: 'Best match',
      sortVersion: 'Newest',
      sortName: 'Name',
      view: 'View:',
      layout: 'Layout',
      listView: 'List',
      gridView: 'Grid',
      unlisted: 'Include unlisted',
      deprecatedOnly: 'Deprecated only',
      loading: 'Loading the index…',
      loadingDetail: 'Loading versions…',
      loadFailed: 'The catalog could not be read. Seiko can still use the index directly.',
      retry: 'Retry',
      summary: (shown, all) => `${shown} of ${all} sei`,
      empty: 'No sei match these filters.',
      clear: 'Clear filters',
      by: 'by',
      copy: 'Copy',
      copied: 'Copied',
      copyHint: (command) => `Copy ${command}`,
      versions: 'Versions',
      versionCount: (n) => (n === 1 ? '1 version' : `${n} versions`),
      noVersions: 'This sei has no versions yet.',
      yanked: 'yanked',
      deprecated: 'deprecated',
      unlisted: 'unlisted',
      advisory: { critical: 'critical', high: 'high', moderate: 'moderate', low: 'low' },
      yankedGroup: (count) => `Show ${count} yanked`,
      project: 'Project page',
      dependencies: 'Dependencies',
      prerequisites: 'Prerequisites',
      optionalPeers: 'Optional peers',
      conflicts: 'Conflicts',
      maintainers: 'Maintainers',
      artifacts: 'Artifacts',
      noArtifacts: 'No artifacts are listed for this version.',
      sourceArchive: 'Archive',
      indexJson: 'Index JSON',
      size: 'Total size',
      liveVersions: 'Live versions',
      packageDeprecated: 'Package deprecated',
      versionDeprecated: 'Version deprecated',
      yankedTitle: 'Version yanked',
      yankedNotice: 'New resolutions skip this version; lock replay still uses it.',
      advisoryTitle: (severity) => `Advisory: ${severity}`,
      externalLabel: 'External',
      external: (files, archives, size) =>
        `${files} file${files === 1 ? '' : 's'}, ${archives} archive${archives === 1 ? '' : 's'}, ${size}`,
      rids: 'Platforms',
      allPlatforms: 'Any platform',
      install: 'sk add',
      installTitle: 'Install',
      up: 'Back to list',
      notFound: 'That sei is not in the catalog.',
      latest: 'latest',
      noJs: 'JavaScript is off; this browser page cannot load the catalog.',
      direct: 'Read the index directly',
    },
    zh: {
      search: '搜索',
      searchPlaceholder: '搜索 sei…',
      searchHint: '按 / 搜索',
      filters: '筛选',
      tag: '标签',
      license: '协议',
      filterTags: '筛选标签',
      all: '全部',
      showFilters: '筛选',
      sort: '排序：',
      sortBest: '最佳匹配',
      sortVersion: '最新',
      sortName: '名字',
      view: '每页：',
      layout: '布局',
      listView: '列表',
      gridView: '网格',
      unlisted: '包含已下架',
      deprecatedOnly: '只看已弃用',
      loading: '正在读取索引…',
      loadingDetail: '正在读取版本…',
      loadFailed: 'catalog 读取失败。Seiko 仍可直接使用该索引。',
      retry: '重试',
      summary: (shown, all) => `显示 ${shown} / ${all} 个 sei`,
      empty: '没有 sei 符合这些筛选。',
      clear: '清除筛选',
      by: '作者',
      copy: '复制',
      copied: '已复制',
      copyHint: (command) => `复制 ${command}`,
      versions: '版本',
      versionCount: (n) => `${n} 个版本`,
      noVersions: '这个 sei 还没有版本。',
      yanked: '已撤回',
      deprecated: '已弃用',
      unlisted: '已下架',
      advisory: { critical: '严重', high: '高', moderate: '中', low: '低' },
      yankedGroup: (count) => `展开 ${count} 个已撤回版本`,
      project: '项目页',
      dependencies: '依赖',
      prerequisites: '前置',
      optionalPeers: '可选 Peer',
      conflicts: '冲突',
      maintainers: '维护者',
      artifacts: '构件',
      noArtifacts: '这个版本没有列出构件。',
      sourceArchive: '归档',
      indexJson: '索引 JSON',
      size: '总大小',
      liveVersions: '在线版本',
      packageDeprecated: '包已弃用',
      versionDeprecated: '版本已弃用',
      yankedTitle: '版本已撤回',
      yankedNotice: '新的解析会跳过此版本，锁重放仍可使用。',
      advisoryTitle: (severity) => `Advisory：${severity}`,
      externalLabel: '外链',
      external: (files, archives, size) => `${files} 个文件，${archives} 个归档，${size}`,
      rids: '平台',
      allPlatforms: '任意平台',
      install: 'sk add',
      installTitle: '安装',
      up: '返回列表',
      notFound: 'catalog 里没有这个 sei。',
      latest: '最新',
      noJs: 'JavaScript 已关闭，这个页面无法读取 catalog。',
      direct: '直接读取索引',
    },
  };

  let { lang = 'en' } = $props();
  let t = $derived(strings[lang] ?? strings.en);

  let status = $state('loading');
  let entries = $state([]);
  let query = $state('');
  let tag = $state('');
  let tagFilter = $state('');
  let license = $state('');
  let sort = $state('best');
  let layout = $state('list');
  let perPage = $state('20');
  let includeUnlisted = $state(false);
  let deprecatedOnly = $state(false);
  let page = $state(1);
  let details = $state({});
  let copied = $state('');
  let route = $state('');
  let selectedVersion = $state('');
  let listPath = $state('./');
  let listScroll = null;
  let retryToken = $state(0);
  let wide = $state(true);
  let searchInput = $state();
  let cardOpen = $state({
    versions: true,
    dependencies: true,
    tags: true,
    maintainers: true,
  });

  const countBy = (pick) => entries.filter(pick).length;
  let tags = $derived(
    [...new Set(entries.flatMap((entry) => entry.tags ?? []))]
      .sort()
      .map((name) => ({ name, count: countBy((entry) => entry.tags?.includes(name)) })),
  );
  let shownTags = $derived(
    tagFilter
      ? tags.filter((item) => item.name.toLowerCase().includes(tagFilter.trim().toLowerCase()))
      : tags,
  );
  let licenses = $derived(
    [...new Set(entries.map((entry) => entry.license).filter(Boolean))]
      .map((name) => ({ name, count: countBy((entry) => entry.license === name) }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
  );

  const matches = $derived.by(() => {
    const needle = query.trim().toLowerCase();
    const rows = entries.filter((entry) => {
      if (!includeUnlisted && entry.unlisted) return false;
      if (deprecatedOnly && !entry.deprecated) return false;
      if (tag && !entry.tags?.includes(tag)) return false;
      if (license && entry.license !== license) return false;
      if (!needle) return true;
      return score(entry, needle) > 0;
    });
    return rows.sort((a, b) => {
      if (sort === 'best') {
        const delta = score(b, needle) - score(a, needle);
        if (delta) return delta;
      }
      if (sort === 'version') {
        const delta = compareVersions(b.version, a.version);
        if (delta) return delta;
      }
      return a.name.localeCompare(b.name);
    });
  });

  const pageSize = $derived(Number(perPage) || 20);
  const pageCount = $derived(Math.max(1, Math.ceil(matches.length / pageSize)));
  const current = $derived(Math.min(page, pageCount));
  const visible = $derived(matches.slice((current - 1) * pageSize, current * pageSize));
  const activeFilters = $derived(
    Boolean(query || tag || license || includeUnlisted || deprecatedOnly),
  );
  const detail = $derived(route ? entries.find((entry) => entry.name === route) : null);
  const knownNames = $derived(new Set(entries.map((entry) => entry.name)));
  const numberFormat = $derived(
    new Intl.NumberFormat(lang === 'zh' ? 'zh-CN' : 'en', { maximumFractionDigits: 1 }),
  );

  $effect(() => {
    if (retryToken > 0) void loadCatalog();
  });

  $effect(() => {
    if (!route || status !== 'ready') return;
    // Only an uncached entry is fetched automatically; a failed one waits for Retry.
    if (!details[route]) void loadDetail(route);
  });

  $effect(() => {
    // Rows show authors and version counts, so the visible page is hydrated too.
    // This keeps running on the detail view: a list prefetch may be in flight
    // when a row is opened, and its caller must not be the only one waiting.
    if (status !== 'ready') return;
    for (const entry of visible) {
      if (!details[entry.name]) void loadDetail(entry.name);
    }
  });

  $effect(() => {
    query, tag, license, includeUnlisted, deprecatedOnly, perPage;
    page = 1;
  });

  // Motion (motion.dev) drives the small UI transitions. Everything checks the
  // reduced-motion preference first, and elements clear inline transforms once
  // an entrance finishes so sticky/positioned children keep working.
  const EASE = [0.22, 1, 0.36, 1];

  function reducedMotion() {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function stickyBottom() {
    const header = document.querySelector('header.header');
    return header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
  }

  function scrollToElement(node, { smooth = false, gap = 20 } = {}) {
    if (!node) return;
    const top = Math.max(
      0,
      window.scrollY + node.getBoundingClientRect().top - stickyBottom() - gap,
    );
    window.scrollTo({ top, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' });
  }

  function isVisible(node) {
    if (!node) return false;
    const rect = node.getBoundingClientRect();
    const top = stickyBottom();
    return rect.bottom > top && rect.top < window.innerHeight;
  }

  async function afterRender(callback) {
    await tick();
    requestAnimationFrame(callback);
  }

  // Entering a detail keeps the browser's list scroll offset, which can leave
  // the package heading above the viewport on a long detail page. Bring the
  // heading back into view only when it is not already fully visible.
  function ensureDetailHeadingVisible() {
    const title = document.querySelector(
      '.sei-browser .pkg-header .pkg-name, .sei-browser .pkg-header .skeleton-heading',
    );
    const header = title?.closest('.pkg-header');
    if (!title || !header) return;
    const rect = title.getBoundingClientRect();
    const top = stickyBottom();
    if (rect.top >= top && rect.bottom <= window.innerHeight) return;
    scrollToElement(header, { smooth: true });
  }

  // Returning to the list restores the pre-detail scroll offset. If the offset
  // cannot be reached (for example a deep-linked detail has no saved offset and
  // the list stays where the detail was), bring the search box into view.
  function restoreListScroll() {
    const saved = listScroll;
    const search = document.querySelector('.sei-browser .search-field');
    if (saved != null) {
      window.scrollTo({ top: saved, behavior: 'auto' });
      requestAnimationFrame(() => {
        if (Math.abs(window.scrollY - saved) > 1 && !isVisible(search)) {
          scrollToElement(search, { smooth: true });
        }
      });
      return;
    }
    if (!isVisible(search)) scrollToElement(search, { smooth: true });
  }

  function fadeIn(node, { y = 6, duration = 0.22, delay = 0 } = {}) {
    if (reducedMotion()) return {};
    const controls = animate(
      node,
      { opacity: [0, 1], transform: [`translateY(${y}px)`, 'translateY(0px)'] },
      { duration, delay, ease: EASE },
    );
    controls.finished.then(
      () => {
        node.style.removeProperty('transform');
      },
      () => {},
    );
    return { destroy: () => controls.stop() };
  }

  function collapse(node, { open = true } = {}) {
    let current = open;
    let controls = null;

    const settle = (value) => {
      node.style.height = value ? 'auto' : '0px';
      node.style.opacity = value ? '1' : '0';
      node.inert = !value;
    };

    settle(open);

    return {
      update(next) {
        const isOpen = next?.open ?? true;
        if (isOpen === current) return;
        const from = node.getBoundingClientRect().height;
        current = isOpen;
        controls?.stop();
        node.inert = !isOpen;
        if (reducedMotion()) {
          settle(isOpen);
          return;
        }
        const to = isOpen ? node.scrollHeight : 0;
        node.style.height = `${from}px`;
        controls = animate(
          node,
          { height: [`${from}px`, `${to}px`], opacity: [isOpen ? 0 : 1, isOpen ? 1 : 0] },
          { duration: 0.24, ease: EASE },
        );
        controls.finished.then(
          () => {
            if (current === isOpen) settle(isOpen);
          },
          () => {},
        );
      },
      destroy() {
        controls?.stop();
      },
    };
  }

  // The sidebar only becomes sticky when it fits the viewport; a taller
  // sidebar stays in normal flow so it lengthens the page instead of needing
  // its own scrollbar (or sticking with its lower half out of view).
  function stickySidebar(node) {
    const desktop = matchMedia('(min-width: 60rem)');
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const header = document.querySelector('header.header');
        const offset = (header?.getBoundingClientRect().height ?? 0) + 16;
        const fits = desktop.matches && node.scrollHeight <= window.innerHeight - offset;
        node.classList.toggle('is-sticky', fits);
      });
    };
    const observer = new ResizeObserver(update);
    observer.observe(node);
    desktop.addEventListener('change', update);
    window.addEventListener('resize', update);
    update();
    return {
      destroy() {
        observer.disconnect();
        desktop.removeEventListener('change', update);
        window.removeEventListener('resize', update);
        cancelAnimationFrame(frame);
      },
    };
  }

  // Rows keep their DOM nodes between filters, sorting, paging and the list/grid
  // switch, so a FLIP pass animates where they came from instead of snapping.
  let beforeRects = null;
  const flips = new WeakMap();

  $effect.pre(() => {
    query;
    tag;
    license;
    includeUnlisted;
    deprecatedOnly;
    sort;
    layout;
    page;
    perPage;
    status;
    route;
    if (route || status !== 'ready' || typeof document === 'undefined') {
      beforeRects = null;
      return;
    }
    beforeRects = new Map(
      [...document.querySelectorAll('.results .row[data-name]')].map((node) => [
        node.dataset.name,
        node.getBoundingClientRect(),
      ]),
    );
  });

  $effect(() => {
    query;
    tag;
    license;
    includeUnlisted;
    deprecatedOnly;
    sort;
    layout;
    page;
    perPage;
    status;
    route;
    const before = beforeRects;
    beforeRects = null;
    if (!before || route || status !== 'ready' || reducedMotion()) return;
    for (const node of document.querySelectorAll('.results .row[data-name]')) {
      const previous = before.get(node.dataset.name);
      if (!previous) continue;
      const next = node.getBoundingClientRect();
      const dx = previous.left - next.left;
      const dy = previous.top - next.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      flips.get(node)?.stop();
      const controls = animate(
        node,
        { transform: [`translate(${dx}px, ${dy}px)`, 'translate(0px, 0px)'] },
        { duration: 0.28, ease: EASE },
      );
      flips.set(node, controls);
      controls.finished.then(
        () => {
          if (flips.get(node) === controls) {
            flips.delete(node);
            node.style.removeProperty('transform');
          }
        },
        () => {},
      );
    }
  });

  onMount(() => {
    void loadCatalog();
    listPath = location.pathname;
    const mq = matchMedia('(min-width: 60rem)');
    wide = mq.matches;
    const onWide = () => {
      wide = mq.matches;
    };
    mq.addEventListener('change', onWide);
    route = new URLSearchParams(location.search).get('sei') ?? '';
    if (route) void afterRender(ensureDetailHeadingVisible);
    const onPop = () => {
      selectedVersion = '';
      const previous = route;
      const next = new URLSearchParams(location.search).get('sei') ?? '';
      route = next;
      if (next) {
        void afterRender(ensureDetailHeadingVisible);
      } else if (previous) {
        void afterRender(restoreListScroll);
      }
    };
    const onKey = (event) => {
      if (event.key === '/' && event.target !== searchInput && !isFormField(event.target)) {
        event.preventDefault();
        searchInput?.focus();
      }
    };
    addEventListener('popstate', onPop);
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('popstate', onPop);
      removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onWide);
    };
  });

  function isFormField(node) {
    return node instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(node.tagName);
  }

  async function loadCatalog() {
    status = 'loading';
    try {
      const response = await fetch(`${INDEX}/catalog.json`, { cache: 'no-store' });
      if (!response.ok) throw new Error(String(response.status));
      const catalog = await response.json();
      if (catalog?.schemaVersion !== 1 || !Array.isArray(catalog.sei)) throw new Error('schema');
      entries = catalog.sei.filter((entry) => typeof entry?.name === 'string');
      status = 'ready';
    } catch {
      entries = [];
      status = 'error';
    }
  }

  async function loadDetail(name) {
    details[name] = { status: 'loading' };
    try {
      const response = await fetch(`${INDEX}/sei/${encodeURIComponent(name)}.json`, {
        cache: 'no-store',
      });
      if (!response.ok) throw new Error(String(response.status));
      details[name] = { status: 'ready', data: await response.json() };
    } catch {
      details[name] = { status: 'error' };
    }
  }

  function openDetail(name) {
    selectedVersion = '';
    if (!route) listScroll = window.scrollY;
    route = name;
    history.pushState(null, '', `?sei=${encodeURIComponent(name)}`);
    void afterRender(ensureDetailHeadingVisible);
  }

  function closeDetail() {
    selectedVersion = '';
    route = '';
    history.pushState(null, '', listPath);
    void afterRender(restoreListScroll);
  }

  function openTag(name) {
    closeDetail();
    tag = name;
  }

  function score(entry, needle) {
    if (!needle) return 1;
    const name = entry.name.toLowerCase();
    if (name === needle) return 100;
    if (name.startsWith(needle)) return 60;
    if (name.includes(needle)) return 40;
    if (entry.tags?.some((item) => item.toLowerCase() === needle)) return 25;
    if (entry.tags?.some((item) => item.toLowerCase().includes(needle))) return 15;
    if ((entry.description ?? '').toLowerCase().includes(needle)) return 10;
    return 0;
  }

  function versionOrder(version) {
    const [core, pre] = String(version ?? '').split('-', 2);
    return { parts: core.split('.').map((part) => Number.parseInt(part, 10) || 0), pre: pre ?? '' };
  }

  function compareVersions(a, b) {
    const left = versionOrder(a);
    const right = versionOrder(b);
    for (let index = 0; index < 3; index += 1) {
      const delta = (left.parts[index] ?? 0) - (right.parts[index] ?? 0);
      if (delta) return delta;
    }
    if (!left.pre || !right.pre) return (left.pre ? 0 : 1) - (right.pre ? 0 : 1);
    return left.pre.localeCompare(right.pre);
  }

  function versionRows(data) {
    const rows = Array.isArray(data?.versions) ? [...data.versions] : [];
    return rows.sort((a, b) => compareVersions(b.version, a.version));
  }

  function commandFor(name, version) {
    // A bare version means "or newer"; brackets pin it exactly.
    return version ? `sk add ${name}@[${version}]` : `sk add ${name}`;
  }

  function copy(text, key, button) {
    const done = () => {
      copied = key;
      if (button && !reducedMotion()) {
        animate(
          button,
          { transform: ['scale(1)', 'scale(0.94)', 'scale(1)'] },
          { duration: 0.22, ease: EASE },
        );
      }
      setTimeout(() => {
        if (copied === key) copied = '';
      }, 1600);
    };
    // The Clipboard API needs a secure context; plain HTTP previews fall back
    // to selecting a temporary textarea and copying it.
    const fallback = () => {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '0';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      area.setSelectionRange(0, text.length);
      try {
        if (document.execCommand('copy')) done();
      } catch {
        // Nothing left to try; leave the button unchanged.
      } finally {
        area.remove();
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  // Version-level relations constrain the whole version; artifact-level ones
  // constrain only that artifact. The sidebar lists both scopes together.
  function mergeRelations(version, field) {
    const seen = new Map();
    for (const relation of [
      ...(version?.[field] ?? []),
      ...(version?.artifacts ?? []).flatMap((artifact) => artifact?.[field] ?? []),
    ]) {
      if (!relation?.name) continue;
      const key = `${relation.name}\u0000${relation.version ?? '*'}`;
      if (!seen.has(key)) seen.set(key, relation);
    }
    return [...seen.values()];
  }

  function relationGroups(version) {
    const groups = [
      { label: t.dependencies, items: mergeRelations(version, 'dependencies') },
      { label: t.prerequisites, items: mergeRelations(version, 'prerequisites') },
      { label: t.optionalPeers, items: mergeRelations(version, 'optionalPeers') },
      { label: t.conflicts, items: mergeRelations(version, 'conflicts') },
    ];
    return groups.filter((group) => group.items.length);
  }

  function artifactRelationGroups(artifact) {
    const groups = [
      { label: t.dependencies, items: artifact?.dependencies ?? [] },
      { label: t.prerequisites, items: artifact?.prerequisites ?? [] },
      { label: t.optionalPeers, items: artifact?.optionalPeers ?? [] },
      { label: t.conflicts, items: artifact?.conflicts ?? [] },
    ];
    return groups.filter((group) => group.items.length);
  }

  function rids(version) {
    return [...new Set((version.artifacts ?? []).map((artifact) => artifact.rid).filter(Boolean))].sort();
  }

  function isYanked(version) {
    return Boolean(version?.yanked || version?.sourceYanked);
  }

  function advisoryRank(severity) {
    const order = ['low', 'moderate', 'high', 'critical'];
    return order.indexOf(String(severity ?? '').trim().toLowerCase());
  }

  function advisoryOf(version) {
    if (version?.advisory?.severity) return version.advisory;
    return [...(version?.sourceAdvisories ?? [])]
      .filter((item) => item?.severity)
      .sort((a, b) => advisoryRank(b.severity) - advisoryRank(a.severity))[0] ?? null;
  }

  function artifactSize(version) {
    return (version?.artifacts ?? []).reduce(
      (sum, artifact) => sum + (Number(artifact?.source?.size) || 0),
      0,
    );
  }

  function formatBytes(bytes) {
    let value = Number(bytes) || 0;
    if (value < 1024) return `${value} B`;
    const units = ['KB', 'MB', 'GB', 'TB'];
    let unit = 0;
    value /= 1024;
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024;
      unit += 1;
    }
    return `${numberFormat.format(value)} ${units[unit]}`;
  }

  function externalOf(artifact) {
    if (artifact?.external) return artifact.external;
    const files = artifact?.externalFiles ?? [];
    const archives = artifact?.externalArchives ?? [];
    if (!files.length && !archives.length) return null;
    const size =
      files.reduce((sum, item) => sum + (Number(item?.size) || 0), 0) +
      archives.reduce((sum, item) => sum + (Number(item?.size) || 0), 0);
    return { files: files.length, archives: archives.length, size, hosts: [] };
  }

  function shortRepo(url) {
    try {
      const parsed = new URL(url);
      const parts = parsed.pathname.split('/').filter(Boolean);
      return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : parsed.host;
    } catch {
      return url;
    }
  }

  function maintainerLink(maintainer) {
    const value = String(maintainer ?? '');
    return value.startsWith('github:')
      ? `https://github.com/${encodeURIComponent(value.slice('github:'.length))}`
      : null;
  }

  function rowData(name) {
    const data = details[name];
    return data?.status === 'ready' ? data.data : null;
  }

  function clearFilters() {
    query = '';
    tag = '';
    license = '';
    includeUnlisted = false;
    deprecatedOnly = false;
  }

  function setLayout(next) {
    layout = next;
  }

  function pageList() {
    const total = pageCount;
    if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
    const pages = [...new Set([1, total, current - 1, current, current + 1])]
      .filter((n) => n >= 1 && n <= total)
      .sort((a, b) => a - b);
    const out = [];
    pages.forEach((n, index) => {
      if (index && n - pages[index - 1] > 1) out.push('gap');
      out.push(n);
    });
    return out;
  }
</script>

{#snippet detailSkeleton(withHeader)}
  {#if withHeader}
    <header class="pkg-header" aria-hidden="true">
      <div class="pkg-heading">
        <span class="skeleton skeleton-heading"></span>
        <span class="skeleton skeleton-byline"></span>
      </div>
      <div class="install-section">
        <span class="skeleton skeleton-install"></span>
      </div>
    </header>
  {/if}
  <div class="detail-grid" aria-hidden="true">
    <div class="detail-main">
      <section class="details">
        <span class="skeleton skeleton-line" style="width: 72%"></span>
        <span class="skeleton skeleton-line" style="width: 48%"></span>
        <div class="skeleton-stats">
          {#each Array(5) as _, index (index)}
            <div>
              <span class="skeleton skeleton-stat-label"></span>
              <span class="skeleton skeleton-stat-value"></span>
            </div>
          {/each}
        </div>
      </section>
      <section class="artifacts">
        {#each Array(3) as _, index (index)}
          <span class="skeleton skeleton-artifact"></span>
        {/each}
      </section>
    </div>
    <aside class="detail-side">
      <div class="skeleton-side-card">
        <span class="skeleton skeleton-side-title"></span>
        {#each Array(4) as _, index (index)}
          <span class="skeleton skeleton-side-row"></span>
        {/each}
      </div>
      <div class="skeleton-side-card">
        <span class="skeleton skeleton-side-title"></span>
        {#each Array(2) as _, index (index)}
          <span class="skeleton skeleton-side-row"></span>
        {/each}
      </div>
    </aside>
  </div>
{/snippet}

{#if route}
  {@const entry = detail}
  <div class="sei-browser not-content" use:fadeIn={{ y: 8, duration: 0.24 }}>
    <a
      class="back"
      href={listPath}
      onclick={(event) => {
        event.preventDefault();
        closeDetail();
      }}>{t.up}</a>

    {#if status === 'loading'}
      <p class="sr-only" role="status">{t.loading}</p>
      {@render detailSkeleton(true)}
    {:else if !entry}
      <p class="muted">{t.notFound} <a href={INDEX_PAGE}>{INDEX_PAGE}</a></p>
    {:else}
      {@const state = details[entry.name]}
      {@const data = state?.status === 'ready' ? state.data : null}
      {@const project = data?.project ?? {}}
      {@const rows = data ? versionRows(data) : []}
      {@const live = rows.filter((version) => !isYanked(version))}
      {@const yanked = rows.filter((version) => isYanked(version))}
      {@const active =
        rows.find((version) => version.version === selectedVersion) ??
        rows.find((version) => version.version === entry.version) ??
        live[0] ??
        rows[0] ??
        null}
      {@const advisory = active ? advisoryOf(active) : null}
      {@const groups = active ? relationGroups(active) : []}
      {@const versionRids = active ? rids(active) : []}
      {@const tags = project.tags ?? entry.tags ?? []}
      {@const command = commandFor(entry.name, active?.version ?? entry.version)}
      {@const installKey = `${entry.name}@${active?.version ?? entry.version ?? ''}`}
      <header class="pkg-header">
        <div class="pkg-heading">
          <div class="pkg-title">
            <h2 class="pkg-name">{entry.name}</h2>
            {#if entry.unlisted}<span class="badge gray">{t.unlisted}</span>{/if}
            {#if entry.deprecated}<span class="badge orange">{t.deprecated}</span>{/if}
            {#if entry.advisory}
              <span class={`badge ${entry.advisory.severity === 'critical' ? 'red' : 'orange'}`}>
                {t.advisory[entry.advisory.severity] ?? entry.advisory.severity}
              </span>
            {/if}
          </div>
          {#if project.authors?.length}
            <p class="byline">{t.by} {project.authors.join(', ')}</p>
          {/if}
        </div>
        {#if state?.status === 'ready'}
          <section class="install-section">
            <h3 class="sr-only">{t.installTitle}</h3>
            <div class="install-box">
              <button
                type="button"
                class="copy"
                aria-label={t.copyHint(command)}
                onclick={(event) => copy(command, installKey, event.currentTarget)}
              >{copied === installKey ? t.copied : t.copy}</button>
              <span class="prompt" aria-hidden="true">$</span>
              {#key command}
                <code use:fadeIn={{ y: 3, duration: 0.16 }}>{command}</code>
              {/key}
            </div>
          </section>
        {:else if !state || state.status === 'loading'}
          <div class="install-section" aria-hidden="true">
            <span class="skeleton skeleton-install"></span>
          </div>
        {/if}
      </header>

      {#if !state || state.status === 'loading'}
        <p class="sr-only" role="status">{t.loadingDetail}</p>
        {@render detailSkeleton(false)}
      {:else if state.status === 'error'}
        <p class="muted detail-state">
          {t.loadFailed}
          <button type="button" class="text-button" onclick={() => loadDetail(entry.name)}>
            {t.retry}
          </button>
        </p>
      {:else}
        <div class="detail-grid" use:fadeIn={{ y: 5, duration: 0.22 }}>
          <div class="detail-main">
            <section class="details">
              {#if project.description || entry.description}
                <p class="pkg-desc">{project.description || entry.description}</p>
              {/if}

              <ul class="links">
                {#if project.repositoryUrl}
                  <li>
                    <a
                      href={project.repositoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={project.repositoryUrl}>{shortRepo(project.repositoryUrl)}</a>
                  </li>
                {/if}
                {#if project.projectUrl}
                  <li>
                    <a
                      href={project.projectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={project.projectUrl}>{t.project}</a>
                  </li>
                {/if}
                <li>
                  <a
                    href={`${INDEX}/sei/${encodeURIComponent(entry.name)}.json`}
                    target="_blank"
                    rel="noopener noreferrer">{t.indexJson}</a>
                </li>
              </ul>

              {#if entry.deprecated || data.deprecated}
                <div class="notice danger" use:fadeIn={{ y: 4, duration: 0.18 }}>
                  <h4>{t.packageDeprecated}</h4>
                  <p>{data.deprecated || entry.deprecated}</p>
                </div>
              {/if}
              {#if active}
                {#key active.version}
                  {#if active.deprecated}
                    <div class="notice danger" use:fadeIn={{ y: 4, duration: 0.18 }}>
                      <h4>{t.versionDeprecated}</h4>
                      <p>{active.deprecated}</p>
                    </div>
                  {/if}
                  {#if advisory}
                    <div
                      class={`notice ${advisory.severity === 'critical' ? 'danger' : ''}`}
                      use:fadeIn={{ y: 4, duration: 0.18 }}
                    >
                      <h4>{t.advisoryTitle(t.advisory[advisory.severity] ?? advisory.severity)}</h4>
                      {#if advisory.url}
                        <p>
                          <a href={advisory.url} target="_blank" rel="noopener noreferrer">{advisory.url}</a>
                        </p>
                      {/if}
                    </div>
                  {/if}
                  {#if isYanked(active)}
                    <div class="notice muted-note" use:fadeIn={{ y: 4, duration: 0.18 }}>
                      <h4>{t.yankedTitle}</h4>
                      <p>{t.yankedNotice}</p>
                    </div>
                  {/if}
                {/key}
              {/if}

              {#key active?.version}
                <dl class="stats" use:fadeIn={{ y: 5, duration: 0.2 }}>
                <div>
                  <dt>{t.license}</dt>
                  <dd>{project.license || entry.license || '—'}</dd>
                </div>
                <div>
                  <dt>{t.dependencies}</dt>
                  <dd>{active ? mergeRelations(active, 'dependencies').length : 0}</dd>
                </div>
                <div>
                  <dt>{t.size}</dt>
                  <dd>{active ? formatBytes(artifactSize(active)) : '—'}</dd>
                </div>
                <div>
                  <dt>{t.rids}</dt>
                  <dd class="platforms">
                    {#if !active}
                      —
                    {:else if versionRids.length}
                      {#each versionRids as rid, index (rid)}<span class="rid">{rid}{#if index < versionRids.length - 1},{/if}</span>{/each}
                    {:else}
                      {t.allPlatforms}
                    {/if}
                  </dd>
                </div>
                <div>
                  <dt>{t.liveVersions}</dt>
                  <dd>{live.length}</dd>
                </div>
              </dl>
              {/key}
            </section>

            {#if active}
              {#key active.version}
                <section class="artifacts" use:fadeIn={{ y: 6, duration: 0.2 }}>
                  <h3 class="section-title">
                    {t.artifacts} <code>{active.version}</code>
                  </h3>
                  {#if !(active.artifacts?.length)}
                    <p class="muted small">{t.noArtifacts}</p>
                  {:else}
                    <ul class="artifact-list">
                      {#each active.artifacts as artifact, index (`${active.version}-${index}`)}
                        {@const external = externalOf(artifact)}
                        {@const artifactGroups = artifactRelationGroups(artifact)}
                        <li class="artifact">
                          <div class="artifact-head">
                            <span class="platform">{artifact.rid ?? t.allPlatforms}</span>
                            {#if artifact.layout}
                              <span class="dim small">{artifact.layout}</span>
                            {/if}
                            <span class="grow"></span>
                            {#if artifact.source?.size}
                              <span class="artifact-size small">{formatBytes(artifact.source.size)}</span>
                            {/if}
                            {#if artifact.source?.url}
                              <a
                                class="source-link"
                                href={artifact.source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={artifact.source.url}>{t.sourceArchive}</a>
                            {/if}
                          </div>
                          {#each artifactGroups as group (group.label)}
                            <div class="artifact-line">
                              <span class="label">{group.label}</span>
                              <code>
                                {group.items
                                  .map((item) => `${item.name} ${item.version ?? '*'}`)
                                  .join('  ')}
                              </code>
                            </div>
                          {/each}
                          {#if artifact.source?.sha256}
                            {@const shaKey = `sha-${entry.name}-${active.version}-${index}`}
                            <div class="artifact-sha">
                              <span class="dim small">sha256</span>
                              <code title={artifact.source.sha256}>{artifact.source.sha256}</code>
                              <button
                                type="button"
                                class="copy"
                                aria-label={t.copyHint(artifact.source.sha256)}
                                onclick={(event) =>
                                  copy(artifact.source.sha256, shaKey, event.currentTarget)}
                              >{copied === shaKey ? t.copied : t.copy}</button>
                            </div>
                          {/if}
                          {#if external}
                            <div class="artifact-line">
                              <span class="label">{t.externalLabel}</span>
                              <span class="dim small">
                                {t.external(
                                  external.files ?? 0,
                                  external.archives ?? 0,
                                  formatBytes(external.size ?? 0),
                                )}{#if external.hosts?.length}{` · ${external.hosts.join(', ')}`}{/if}
                              </span>
                            </div>
                          {/if}
                        </li>
                      {/each}
                    </ul>
                  {/if}
                </section>
              {/key}
            {/if}
          </div>

          <aside class="detail-side" use:stickySidebar>
            <section class="side-card">
              <button
                type="button"
                class="side-toggle"
                aria-expanded={cardOpen.versions}
                aria-controls="side-versions"
                onclick={() => (cardOpen.versions = !cardOpen.versions)}
              >
                <span class="side-chevron" aria-hidden="true">▾</span>
                <span>{t.versions} <span class="dim">({rows.length})</span></span>
              </button>
              <div id="side-versions" class="side-collapse" use:collapse={{ open: cardOpen.versions }}>
                <div class="side-body">
                  {#if rows.length === 0}
                    <p class="muted small">{t.noVersions}</p>
                  {:else}
                    {#if live.length}
                      <ul class="version-list">
                        {#each live as version (version.version)}
                          {@const itemAdvisory = advisoryOf(version)}
                          <li>
                            <button
                              type="button"
                              class="version-item"
                              class:on={active?.version === version.version}
                              aria-pressed={active?.version === version.version}
                              onclick={() => (selectedVersion = version.version)}
                            >
                              <span class="version-line">
                                <code>{version.version}</code>
                                {#if version.version === entry.version}
                                  <span class="badge accent">{t.latest}</span>
                                {/if}
                                {#if version.deprecated}
                                  <span class="badge orange">{t.deprecated}</span>
                                {/if}
                                {#if itemAdvisory}
                                  <span
                                    class={`badge ${itemAdvisory.severity === 'critical' ? 'red' : 'orange'}`}
                                  >
                                    {t.advisory[itemAdvisory.severity] ?? itemAdvisory.severity}
                                  </span>
                                {/if}
                              </span>
                              <span class="version-platforms">
                                {rids(version).join(', ') || t.allPlatforms}
                              </span>
                            </button>
                          </li>
                        {/each}
                      </ul>
                    {/if}
                    {#if yanked.length}
                      <details class="yanked">
                        <summary>{t.yankedGroup(yanked.length)}</summary>
                        <ul class="version-list">
                          {#each yanked as version (version.version)}
                            {@const itemAdvisory = advisoryOf(version)}
                            <li>
                              <button
                                type="button"
                                class="version-item"
                                class:on={active?.version === version.version}
                                aria-pressed={active?.version === version.version}
                                onclick={() => (selectedVersion = version.version)}
                              >
                                <span class="version-line">
                                  <code>{version.version}</code>
                                  {#if version.version === entry.version}
                                    <span class="badge accent">{t.latest}</span>
                                  {/if}
                                  <span class="badge gray">{t.yanked}</span>
                                  {#if itemAdvisory}
                                    <span
                                      class={`badge ${itemAdvisory.severity === 'critical' ? 'red' : 'orange'}`}
                                    >
                                      {t.advisory[itemAdvisory.severity] ?? itemAdvisory.severity}
                                    </span>
                                  {/if}
                                </span>
                                <span class="version-platforms">
                                  {rids(version).join(', ') || t.allPlatforms}
                                </span>
                              </button>
                            </li>
                          {/each}
                        </ul>
                      </details>
                    {/if}
                  {/if}
                </div>
              </div>
            </section>

            {#if active && groups.length}
              <section class="side-card">
                <button
                  type="button"
                  class="side-toggle"
                  aria-expanded={cardOpen.dependencies}
                  aria-controls="side-dependencies"
                  onclick={() => (cardOpen.dependencies = !cardOpen.dependencies)}
                >
                  <span class="side-chevron" aria-hidden="true">▾</span>
                  <span>{t.dependencies} <span class="dim">({active.version})</span></span>
                </button>
                <div
                  id="side-dependencies"
                  class="side-collapse"
                  use:collapse={{ open: cardOpen.dependencies }}
                >
                  {#key active.version}
                    <div class="side-body" use:fadeIn={{ y: 0, duration: 0.16 }}>
                      {#each groups as group (group.label)}
                        <div class="dep-group">
                          <h4 class="dep-heading">{group.label}</h4>
                          <ul class="dep-list">
                            {#each group.items as relation (`${relation.name} ${relation.version ?? ''}`)}
                              <li class="dep-row">
                                {#if knownNames.has(relation.name)}
                                  <a
                                    class="dep-name"
                                    href={`?sei=${encodeURIComponent(relation.name)}`}
                                    title={relation.name}
                                    onclick={(event) => {
                                      event.preventDefault();
                                      openDetail(relation.name);
                                    }}>{relation.name}</a>
                                {:else}
                                  <span class="dep-name plain" title={relation.name}>{relation.name}</span>
                                {/if}
                                <code class="dep-range" title={relation.version ?? '*'}>{relation.version ?? '*'}</code>
                              </li>
                            {/each}
                          </ul>
                        </div>
                      {/each}
                    </div>
                  {/key}
                </div>
              </section>
            {/if}

            {#if tags.length}
              <section class="side-card">
                <button
                  type="button"
                  class="side-toggle"
                  aria-expanded={cardOpen.tags}
                  aria-controls="side-tags"
                  onclick={() => (cardOpen.tags = !cardOpen.tags)}
                >
                  <span class="side-chevron" aria-hidden="true">▾</span>
                  <span>{t.tag}</span>
                </button>
                <div id="side-tags" class="side-collapse" use:collapse={{ open: cardOpen.tags }}>
                  <div class="side-body">
                    <div class="chips">
                      {#each tags as item (item)}
                        <button type="button" class="tag" onclick={() => openTag(item)}>#{item}</button>
                      {/each}
                    </div>
                  </div>
                </div>
              </section>
            {/if}

            {#if data.maintainers?.length}
              <section class="side-card">
                <button
                  type="button"
                  class="side-toggle"
                  aria-expanded={cardOpen.maintainers}
                  aria-controls="side-maintainers"
                  onclick={() => (cardOpen.maintainers = !cardOpen.maintainers)}
                >
                  <span class="side-chevron" aria-hidden="true">▾</span>
                  <span>{t.maintainers}</span>
                </button>
                <div
                  id="side-maintainers"
                  class="side-collapse"
                  use:collapse={{ open: cardOpen.maintainers }}
                >
                  <div class="side-body">
                    <ul class="maintainer-list">
                      {#each data.maintainers as maintainer (maintainer)}
                        {@const link = maintainerLink(maintainer)}
                        <li>
                          {#if link}
                            <a href={link} target="_blank" rel="noopener noreferrer">{maintainer}</a>
                          {:else}
                            <span>{maintainer}</span>
                          {/if}
                        </li>
                      {/each}
                    </ul>
                  </div>
                </div>
              </section>
            {/if}
          </aside>
        </div>
      {/if}
    {/if}
  </div>
{:else}
  <div class="sei-browser not-content" use:fadeIn={{ y: 8, duration: 0.24 }}>
    <label class="search-field">
      <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" stroke-linecap="round" />
      </svg>
      <span class="sr-only">{t.search}</span>
      <input
        bind:this={searchInput}
        type="search"
        bind:value={query}
        placeholder={t.searchPlaceholder}
        spellcheck="false"
        autocomplete="off"
      />
      <kbd aria-hidden="true">/</kbd>
    </label>

    <div class="layout">
      <aside class="facets" aria-label={t.filters}>
        <details class="facet-panel" open={wide}>
        <summary>{t.showFilters}</summary>
        {#if tags.length}
          <details open>
            <summary>{t.tag}</summary>
            {#if tags.length > 8}
              <input
                class="facet-filter"
                type="search"
                bind:value={tagFilter}
                placeholder={t.filterTags}
                aria-label={t.filterTags}
              />
            {/if}
            <ul>
              <li>
                <button type="button" class:on={!tag} onclick={() => (tag = '')}>
                  <span>{t.all}</span><span class="dim">{entries.length}</span>
                </button>
              </li>
              {#each shownTags as item (item.name)}
                <li>
                  <button type="button" class:on={tag === item.name} onclick={() => (tag = item.name)}>
                    <span>#{item.name}</span><span class="dim">{item.count}</span>
                  </button>
                </li>
              {/each}
            </ul>
          </details>
        {/if}

        {#if licenses.length}
          <details open>
            <summary>{t.license}</summary>
            <ul>
              <li>
                <button type="button" class:on={!license} onclick={() => (license = '')}>
                  <span>{t.all}</span><span class="dim">{entries.length}</span>
                </button>
              </li>
              {#each licenses as item (item.name)}
                <li>
                  <button type="button" class:on={license === item.name} onclick={() => (license = item.name)}>
                    <span>{item.name}</span><span class="dim">{item.count}</span>
                  </button>
                </li>
              {/each}
            </ul>
          </details>
        {/if}

        <div class="toggles">
          <label><input type="checkbox" bind:checked={includeUnlisted} />{t.unlisted}</label>
          <label><input type="checkbox" bind:checked={deprecatedOnly} />{t.deprecatedOnly}</label>
        </div>
        </details>
      </aside>

      <div class="main">
        <div class="controls">
          <label class="control">
            <span>{t.sort}</span>
            <select bind:value={sort}>
              <option value="best">{t.sortBest}</option>
              <option value="version">{t.sortVersion}</option>
              <option value="name">{t.sortName}</option>
            </select>
          </label>
          <label class="control">
            <span>{t.view}</span>
            <select bind:value={perPage}>
              <option value="20">20</option>
              <option value="50">50</option>
            </select>
          </label>
          <div class="view-toggle" role="group" aria-label={t.layout}>
            <button
              type="button"
              class:on={layout === 'list'}
              aria-pressed={layout === 'list'}
              aria-label={t.listView}
              onclick={() => setLayout('list')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" stroke-linecap="round" />
              </svg>
            </button>
            <button
              type="button"
              class:on={layout === 'grid'}
              aria-pressed={layout === 'grid'}
              aria-label={t.gridView}
              onclick={() => setLayout('grid')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="4" y="4" width="6" height="6" /><rect x="14" y="4" width="6" height="6" />
                <rect x="4" y="14" width="6" height="6" /><rect x="14" y="14" width="6" height="6" />
              </svg>
            </button>
          </div>

          <nav class="pager" aria-label={t.summary(matches.length, entries.length)}>
            <button type="button" disabled={current <= 1} onclick={() => (page = current - 1)}>←</button>
            {#each pageList() as item, index (index)}
              {#if item === 'gap'}
                <span class="dim">…</span>
              {:else}
                <button
                  type="button"
                  class:on={item === current}
                  aria-current={item === current ? 'page' : undefined}
                  onclick={() => (page = item)}>{item}</button>
              {/if}
            {/each}
            <button type="button" disabled={current >= pageCount} onclick={() => (page = current + 1)}>→</button>
          </nav>
        </div>

        <p class="status" aria-live="polite">
          {#if status === 'loading'}
            <span class="sr-only">{t.loading}</span>
          {:else if status === 'error'}
            {t.loadFailed}
            <button type="button" class="text-button" onclick={() => (retryToken += 1)}>{t.retry}</button>
          {:else}
            {t.summary(matches.length, entries.length)}
            {#if activeFilters}
              <button type="button" class="text-button" onclick={clearFilters}>{t.clear}</button>
            {/if}
          {/if}
        </p>

        <noscript>
          <p class="empty">{t.noJs} <a href={`${INDEX}/index.json`}>{t.direct}</a></p>
        </noscript>

        {#if status === 'ready' && visible.length === 0}
          <p class="empty">
            {t.empty}
            {#if activeFilters}
              <button type="button" class="text-button" onclick={clearFilters}>{t.clear}</button>
            {/if}
          </p>
        {/if}

        {#if status === 'loading'}
          <ul class="results skeleton-results" aria-hidden="true">
            {#each Array(5) as _, index (index)}
              <li class="row skeleton-row">
                <div class="row-body">
                  <span
                    class="skeleton skeleton-title"
                    style={`width: ${['38%', '30%', '44%', '34%', '40%'][index]}`}
                  ></span>
                  <span class="skeleton skeleton-line" style="width: 82%"></span>
                  <span class="skeleton skeleton-line" style="width: 58%"></span>
                  <div class="skeleton-chips">
                    <span class="skeleton skeleton-chip"></span>
                    <span class="skeleton skeleton-chip"></span>
                    <span class="skeleton skeleton-chip"></span>
                  </div>
                </div>
                <div class="row-side">
                  <span class="skeleton skeleton-small" style="width: 3.5rem"></span>
                  <span class="skeleton skeleton-small" style="width: 4.5rem"></span>
                  <span class="skeleton skeleton-button"></span>
                </div>
              </li>
            {/each}
          </ul>
        {:else}
          <ul class="results" class:grid={layout === 'grid'}>
            {#each visible as entry, index (entry.name)}
              {@const href = `?sei=${encodeURIComponent(entry.name)}`}
              {@const data = rowData(entry.name)}
              <li
                class="row"
                data-name={entry.name}
                use:fadeIn={{ y: 8, delay: Math.min(index, 8) * 0.025 }}
              >
              <div class="row-body">
                <div class="row-head">
                  <a
                    class="name"
                    href={href}
                    onclick={(event) => {
                      event.preventDefault();
                      openDetail(entry.name);
                    }}>{entry.name}</a>
                  {#if data?.project?.authors?.length}
                    <span class="by">{t.by} {data.project.authors.join(', ')}</span>
                  {/if}
                  {#if entry.unlisted}<span class="badge gray">{t.unlisted}</span>{/if}
                  {#if entry.deprecated}<span class="badge orange">{t.deprecated}</span>{/if}
                  {#if entry.advisory}
                    <span class={`badge ${entry.advisory.severity === 'critical' ? 'red' : 'orange'}`}>
                      {t.advisory[entry.advisory.severity] ?? entry.advisory.severity}
                    </span>
                  {/if}
                </div>
                {#if entry.description}<p class="sei-description">{entry.description}</p>{/if}
                <div class="row-meta">
                  {#if entry.license}<span class="badge">{entry.license}</span>{/if}
                  {#each entry.tags ?? [] as item (item)}
                    <button type="button" class="tag" onclick={() => (tag = item)}>#{item}</button>
                  {/each}
                </div>
                {#if layout === 'grid' && entry.version}
                  {@const command = commandFor(entry.name)}
                  <div class="row-foot">
                    <code class="command">{command}</code>
                    <button
                      type="button"
                      class="copy"
                      aria-label={t.copyHint(command)}
                      onclick={(event) => copy(command, entry.name, event.currentTarget)}
                    >{copied === entry.name ? t.copied : t.copy}</button>
                  </div>
                {/if}
              </div>
              {#if layout !== 'grid'}
                {@const command = commandFor(entry.name, entry.version)}
                <div class="row-side">
                  {#if entry.version}
                    <code class="dim">{entry.version}</code>
                    <span class="dim small">{data?.versions?.length ? t.versionCount(data.versions.length) : ''}</span>
                    <button
                      type="button"
                      class="copy"
                      aria-label={t.copyHint(command)}
                      onclick={(event) => copy(command, entry.name, event.currentTarget)}
                    >{copied === entry.name ? t.copied : t.copy}</button>
                  {/if}
                </div>
              {/if}
            </li>
          {/each}
        </ul>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .sei-browser {
    margin-block: 1rem 2.5rem;
  }

  .search-field {
    position: relative;
    display: flex;
    align-items: center;
    margin-bottom: 1rem;
  }

  .search-icon {
    position: absolute;
    inset-inline-start: 0.75rem;
    color: var(--sl-color-gray-3);
    pointer-events: none;
  }

  input[type='search'] {
    width: 100%;
    padding: 0.7rem 2.2rem 0.7rem 2.3rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 0;
    background: var(--sl-color-bg);
    color: var(--sl-color-text);
    font: inherit;
  }

  .search-field kbd {
    position: absolute;
    inset-inline-end: 0.6rem;
    padding: 0.05rem 0.4rem;
    border: 1px solid var(--sl-color-hairline);
    color: var(--sl-color-gray-3);
    font-family: var(--sl-font-mono);
    font-size: var(--sl-text-xs);
    pointer-events: none;
  }

  input[type='search']:focus-visible,
  button:focus-visible,
  select:focus-visible,
  a:focus-visible {
    outline: 2px solid var(--sl-color-text-accent);
    outline-offset: 1px;
  }

  .layout {
    display: grid;
    gap: 1.5rem;
  }

  @media (min-width: 60rem) {
    .layout {
      grid-template-columns: 15rem minmax(0, 1fr);
      align-items: start;
    }

    .facets {
      position: sticky;
      top: calc(var(--sl-nav-height) + 1rem);
      max-height: calc(100vh - var(--sl-nav-height) - 2rem);
      overflow: auto;
    }
  }

  .facets {
    display: grid;
    gap: 0.75rem;
    align-content: start;
    font-size: var(--sl-text-sm);
  }

  .facet-panel {
    display: block;
    border: 1px solid var(--sl-color-hairline);
    background: color-mix(in oklab, var(--sl-color-bg) 94%, var(--sl-color-accent-low));
  }

  /* Author `display` on the children beats the UA collapse rule. */
  .facet-panel:not([open]) > :not(summary) {
    display: none;
  }

  .facet-panel > summary {
    display: none;
    padding: 0.55rem 0.7rem;
    font-weight: 700;
    cursor: pointer;
  }

  @media (max-width: 59.99rem) {
    .facet-panel > summary {
      display: block;
    }

    .facet-panel[open] > summary {
      border-bottom: 1px solid var(--sl-color-hairline);
    }
  }

  /* One frame for the whole panel; sections are divided by rules. */
  .facet-panel > details,
  .facet-panel > .toggles {
    padding: 0.55rem 0.7rem 0.6rem;
  }

  .facet-panel > details + details,
  .facet-panel > details + .toggles {
    border-top: 1px solid var(--sl-color-hairline);
  }

  .facets summary {
    font-weight: 700;
    cursor: pointer;
    list-style: none;
  }

  .facets summary::after {
    content: '⌄';
    float: inline-end;
    color: var(--sl-color-gray-3);
  }

  .facets details:not([open]) summary::after {
    content: '›';
  }

  .facet-filter {
    margin-top: 0.4rem;
    padding: 0.25rem 0.4rem !important;
    font-size: var(--sl-text-xs) !important;
  }

  .facets ul {
    display: grid;
    gap: 0.1rem;
    margin: 0.4rem 0 0;
    padding: 0;
    list-style: none;
  }

  .facets li button {
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
    width: 100%;
    padding: 0.22rem 0.3rem;
    border: 0;
    background: none;
    color: var(--sl-color-gray-2);
    font: inherit;
    font-size: var(--sl-text-xs);
    text-align: start;
    cursor: pointer;
  }

  .facets li button:hover {
    background: var(--sl-color-accent-low);
    color: var(--sl-color-text-accent);
  }

  button.on,
  .facets li button.on {
    background: var(--sl-color-accent-low);
    color: var(--sl-color-text-accent);
    font-weight: 650;
  }

  .toggles {
    display: grid;
    gap: 0.35rem;
    font-size: var(--sl-text-xs);
  }

  .toggles label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    cursor: pointer;
  }

  .main {
    display: grid;
    gap: 0.7rem;
    min-width: 0;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.9rem;
  }

  .control {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--sl-color-gray-2);
    font-size: var(--sl-text-sm);
    font-weight: 600;
  }

  .control select {
    padding: 0.3rem 0.4rem;
    border: 1px solid var(--sl-color-hairline);
    background: var(--sl-color-bg);
    color: var(--sl-color-text);
    font: inherit;
    font-size: var(--sl-text-sm);
  }

  .view-toggle {
    display: flex;
    margin-inline-start: auto;
  }

  .view-toggle button,
  .pager button {
    display: grid;
    place-items: center;
    min-width: 1.9rem;
    padding: 0.35rem 0.4rem;
    border: 1px solid var(--sl-color-hairline);
    background: none;
    color: var(--sl-color-gray-2);
    font: inherit;
    font-size: var(--sl-text-xs);
    cursor: pointer;
  }

  .view-toggle button + button,
  .pager button + button {
    border-inline-start: 0;
  }

  .pager button:disabled {
    color: var(--sl-color-gray-5);
    cursor: default;
  }

  .pager {
    display: flex;
    align-items: center;
    margin-inline-start: auto;
  }

  .status,
  .empty,
  .dim,
  .muted {
    color: var(--sl-color-gray-3);
  }

  .status,
  .empty,
  .muted {
    margin: 0;
    font-size: var(--sl-text-xs);
  }

  .results {
    display: grid;
    gap: 0.7rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .results.grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 48rem) {
    .results.grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .row {
    display: flex;
    gap: 0.9rem;
    align-items: flex-start;
    overflow: hidden;
    padding: 0.85rem;
    border: 1px solid var(--sl-color-hairline);
    background: color-mix(in oklab, var(--sl-color-bg) 94%, var(--sl-color-accent-low));
    transition: border-color 150ms ease;
  }

  .grid .row {
    flex-direction: column;
    gap: 0.5rem;
    min-height: 0;
  }

  .grid .row-body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.3rem;
  }

  .grid .row-meta {
    margin-top: auto;
    mask-image: none;
  }

  .row:hover {
    border-color: var(--sl-color-accent-high);
  }

  .row-body {
    display: grid;
    flex: 1;
    gap: 0.3rem;
    min-width: 0;
    align-content: start;
  }

  .grid .row-body {
    width: 100%;
  }

  /* The grid card has room for the whole description. */
  .grid .sei-description {
    display: block;
    min-height: 3em;
    overflow: visible;
    -webkit-line-clamp: none;
  }

  .row-head {
    display: flex;
    flex-wrap: nowrap;
    align-items: baseline;
    gap: 0.4rem;
    min-width: 0;
    overflow: hidden;
  }

  /* Long names truncate instead of wrapping, so list rows keep one height. */
  .name {
    min-width: 0;
    overflow: hidden;
    color: var(--sl-color-text-accent);
    font-size: var(--sl-text-lg);
    font-weight: 700;
    text-decoration: none;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .name:hover {
    text-decoration: underline;
  }

  .by {
    flex: none;
    color: var(--sl-color-gray-3);
    font-size: var(--sl-text-xs);
    white-space: nowrap;
  }

  .grid .row-head {
    flex-wrap: wrap;
  }

  .grid .name {
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .sei-description {
    display: -webkit-box;
    min-height: 3em;
    margin: 0;
    overflow: hidden;
    color: var(--sl-color-text);
    font-size: var(--sl-text-sm);
    line-height: 1.5;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .row-meta,
  .row-foot,
  .row-side {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    min-width: 0;
    font-size: var(--sl-text-xs);
  }

  /* One line only: a wrapped tag row would make every card a different height. */
  .row-meta {
    flex-wrap: nowrap;
    overflow: hidden;
    mask-image: linear-gradient(to right, #000 calc(100% - 1.5rem), transparent);
  }

  .row-meta > * {
    flex: none;
  }

  .row-foot {
    flex-wrap: wrap;
  }

  .row-side {
    flex: none;
    flex-direction: column;
    align-items: flex-end;
    justify-content: center;
    gap: 0.15rem;
  }

  .row-foot {
    justify-content: space-between;
    margin-top: 0.2rem;
    padding-top: 0.4rem;
    border-top: 1px solid var(--sl-color-hairline);
  }

  .command {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--sl-color-gray-3);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .badge {
    padding: 0.05rem 0.4rem;
    border: 1px solid var(--sl-color-hairline);
    color: var(--sl-color-gray-2);
    font-size: var(--sl-text-xs);
    white-space: nowrap;
  }

  .badge.red {
    border-color: var(--sl-color-red);
    color: var(--sl-color-red-high);
  }

  .badge.orange {
    border-color: var(--sl-color-orange);
    color: var(--sl-color-orange-high);
  }

  .badge.gray {
    color: var(--sl-color-gray-3);
  }

  .tag {
    padding: 0.05rem 0.4rem;
    border: 1px solid var(--sl-color-hairline);
    background: none;
    color: var(--sl-color-gray-2);
    font: inherit;
    font-size: var(--sl-text-xs);
    cursor: pointer;
  }

  .tag:hover {
    border-color: var(--sl-color-accent-high);
    color: var(--sl-color-text-accent);
  }

  .copy,
  .text-button {
    padding: 0.05rem 0.45rem;
    border: 1px solid var(--sl-color-hairline);
    background: none;
    color: var(--sl-color-gray-2);
    font: inherit;
    font-size: var(--sl-text-xs);
    white-space: nowrap;
    cursor: pointer;
  }

  .copy:hover,
  .text-button:hover {
    border-color: var(--sl-color-accent-high);
    color: var(--sl-color-text-accent);
  }

  .tag,
  .copy,
  .text-button,
  .back {
    transition:
      border-color 150ms ease,
      color 150ms ease;
  }

  .text-button {
    border: 0;
    text-decoration: underline;
  }

  .small {
    font-size: var(--sl-text-xs);
  }

  /* detail */

  .back {
    display: inline-block;
    margin-bottom: 0.75rem;
    color: var(--sl-color-gray-3);
    font-size: var(--sl-text-xs);
    text-decoration: none;
  }

  .back:hover {
    color: var(--sl-color-text-accent);
  }

  .back::before {
    content: '← ';
  }

  .pkg-header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem 1.5rem;
    padding-bottom: 0.9rem;
    border-bottom: 1px solid var(--sl-color-hairline);
  }

  .pkg-heading {
    display: grid;
    flex: 1 1 16rem;
    gap: 0.35rem;
    min-width: 0;
  }

  .pkg-title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
    min-width: 0;
  }

  .pkg-name {
    margin: 0;
    font-family: var(--sl-font-mono);
    font-size: var(--sl-text-3xl);
    font-weight: 650;
    line-height: 1.15;
    overflow-wrap: anywhere;
  }

  .byline {
    margin: 0;
    color: var(--sl-color-gray-3);
    font-size: var(--sl-text-sm);
  }

  .detail-state {
    margin-top: 1rem;
  }

  .detail-grid {
    display: grid;
    grid-template-areas:
      'details'
      'side'
      'artifacts';
    gap: 1.25rem 1.5rem;
    padding-top: 1rem;
  }

  @media (min-width: 60rem) {
    .detail-grid {
      grid-template-columns: minmax(0, 1fr) 19rem;
      grid-template-areas:
        'details side'
        'artifacts side';
      align-items: start;
    }

    .detail-side.is-sticky {
      position: sticky;
      top: calc(var(--sl-nav-height) + 1rem);
    }
  }

  /* The wrapper only groups the left column in markup; the grid places each
     section, so the sidebar comes before artifacts on narrow screens. */
  .detail-main {
    display: contents;
  }

  .details {
    grid-area: details;
    display: grid;
    gap: 0.75rem;
    min-width: 0;
  }

  .install-section {
    flex: 0 1 auto;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    margin-inline-start: auto;
  }

  @media (min-width: 60rem) {
    /* Let the box widen for long commands, keeping the one-line command
       intact until the header itself runs out of room. */
    .install-section {
      width: max-content;
      min-width: min(19rem, 100%);
    }
  }

  .artifacts {
    grid-area: artifacts;
    display: grid;
    gap: 0.4rem;
    min-width: 0;
  }

  .pkg-desc {
    max-width: 42rem;
    margin: 0;
    color: var(--sl-color-gray-2);
    font-size: var(--sl-text-base);
    line-height: 1.55;
  }

  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--sl-text-sm);
  }

  .links a {
    color: var(--sl-color-text-accent);
    text-decoration: none;
  }

  .links a:hover {
    text-decoration: underline;
  }

  .links a::after {
    content: ' ↗';
    font-size: 0.8em;
  }

  .notice {
    display: grid;
    gap: 0.2rem;
    padding: 0.5rem 0.65rem;
    border: 1px solid var(--sl-color-orange);
    background: color-mix(in oklab, var(--sl-color-orange) 10%, transparent);
    color: var(--sl-color-orange-high);
    font-size: var(--sl-text-sm);
  }

  .notice.danger {
    border-color: var(--sl-color-red);
    background: color-mix(in oklab, var(--sl-color-red) 10%, transparent);
    color: var(--sl-color-red-high);
  }

  .notice.muted-note {
    border-color: var(--sl-color-hairline);
    background: color-mix(in oklab, var(--sl-color-bg) 94%, var(--sl-color-accent-low));
    color: var(--sl-color-gray-2);
  }

  .notice h4 {
    margin: 0;
    font-size: var(--sl-text-sm);
    font-weight: 650;
  }

  .notice p {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .notice a {
    color: inherit;
    text-decoration: underline;
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr));
    gap: 0.8rem 1rem;
    margin: 0.25rem 0 0;
    padding: 0.85rem 0;
    border-block: 1px solid var(--sl-color-hairline);
  }

  .stats div {
    display: grid;
    gap: 0.15rem;
    align-content: start;
    min-width: 0;
  }

  .stats dt {
    color: var(--sl-color-gray-3);
    font-size: var(--sl-text-xs);
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  .stats dd {
    margin: 0;
    color: var(--sl-color-text);
    font-family: var(--sl-font-mono);
    font-size: var(--sl-text-sm);
    overflow-wrap: break-word;
  }

  .stats dd.platforms .rid {
    white-space: nowrap;
  }

  .stats dd.platforms .rid:not(:last-child) {
    margin-inline-end: 0.35em;
  }

  .section-title {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.5rem;
    margin: 0 0 0.5rem;
    color: var(--sl-color-gray-3);
    font-size: var(--sl-text-xs);
    font-weight: 650;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  .section-title code {
    font-family: var(--sl-font-mono);
    font-size: var(--sl-text-xs);
    text-transform: none;
  }

  .install-box {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.5rem 0.6rem;
    border: 1px solid var(--sl-color-hairline);
    background: color-mix(in oklab, var(--sl-color-bg) 94%, var(--sl-color-accent-low));
    font-size: var(--sl-text-sm);
  }

  .install-box .prompt {
    color: var(--sl-color-gray-3);
    font-family: var(--sl-font-mono);
    user-select: none;
  }

  .install-box code {
    flex: 1;
    min-width: 0;
    font-family: var(--sl-font-mono);
    overflow-wrap: anywhere;
    white-space: normal;
  }

  .artifact-list {
    display: grid;
    gap: 0.55rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .artifact {
    display: grid;
    gap: 0.3rem;
    padding: 0.6rem 0.7rem;
    border: 1px solid var(--sl-color-hairline);
    background: color-mix(in oklab, var(--sl-color-bg) 96%, var(--sl-color-accent-low));
    font-size: var(--sl-text-sm);
  }

  .artifact-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem 0.6rem;
  }

  .artifact-head .platform {
    padding: 0.05rem 0.4rem;
    border: 1px solid var(--sl-color-hairline);
    font-family: var(--sl-font-mono);
    font-size: var(--sl-text-xs);
  }

  .artifact-head .grow {
    flex: 1;
  }

  .artifact-size {
    font-family: var(--sl-font-mono);
  }

  .source-link {
    color: var(--sl-color-text-accent);
    font-size: var(--sl-text-xs);
    text-decoration: none;
  }

  .source-link:hover {
    text-decoration: underline;
  }

  .source-link::after {
    content: ' ↗';
  }

  .artifact-line {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.3rem 0.5rem;
    min-width: 0;
  }

  .artifact-line .label {
    min-width: 4.5rem;
    color: var(--sl-color-gray-3);
    font-size: var(--sl-text-xs);
  }

  .artifact-line code,
  .artifact-sha code {
    font-family: var(--sl-font-mono);
    font-size: var(--sl-text-xs);
    overflow-wrap: anywhere;
  }

  .artifact-sha {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    min-width: 0;
  }

  .artifact-sha code {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--sl-color-gray-3);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .detail-side {
    grid-area: side;
    display: grid;
    gap: 1.1rem;
    align-content: start;
    min-width: 0;
  }

  .side-card {
    display: block;
    min-width: 0;
  }

  .side-toggle {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    color: var(--sl-color-gray-3);
    font: inherit;
    font-size: var(--sl-text-xs);
    font-weight: 650;
    letter-spacing: 0.05em;
    text-align: start;
    text-transform: uppercase;
    cursor: pointer;
    transition: color 150ms ease;
  }

  .side-toggle:hover {
    color: var(--sl-color-text-accent);
  }

  .side-chevron {
    display: inline-block;
    width: 0.7rem;
    font-size: 0.7rem;
    line-height: 1;
    transition: transform 160ms ease;
  }

  .side-toggle[aria-expanded='false'] .side-chevron {
    transform: rotate(-90deg);
  }

  .side-collapse {
    overflow: hidden;
  }

  .side-body {
    display: grid;
    gap: 0.5rem;
    min-width: 0;
    padding-block-start: 0.45rem;
    padding-inline-start: 1.05rem;
  }

  .version-list {
    display: grid;
    gap: 0.15rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .version-item {
    display: grid;
    gap: 0.1rem;
    width: 100%;
    padding: 0.3rem 0.4rem;
    border: 1px solid transparent;
    background: none;
    color: var(--sl-color-text);
    font: inherit;
    font-size: var(--sl-text-sm);
    text-align: start;
    cursor: pointer;
    transition:
      border-color 150ms ease,
      background-color 150ms ease;
  }

  .version-item:hover {
    background: color-mix(in oklab, var(--sl-color-bg) 92%, var(--sl-color-accent-low));
  }

  .version-item.on {
    border-color: var(--sl-color-accent-high);
    background: var(--sl-color-accent-low);
  }

  .version-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.3rem;
  }

  .version-line code {
    font-family: var(--sl-font-mono);
    font-size: var(--sl-text-sm);
  }

  .version-platforms {
    color: var(--sl-color-gray-3);
    font-size: var(--sl-text-xs);
    overflow-wrap: anywhere;
  }

  .badge.accent {
    border-color: var(--sl-color-accent);
    color: var(--sl-color-text-accent);
  }

  .yanked summary {
    color: var(--sl-color-gray-3);
    font-size: var(--sl-text-xs);
    cursor: pointer;
  }

  .dep-group {
    display: grid;
    gap: 0.15rem;
  }

  .dep-heading {
    margin: 0;
    color: var(--sl-color-gray-3);
    font-size: var(--sl-text-xs);
    font-weight: 600;
  }

  .dep-list {
    display: grid;
    gap: 0.1rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .dep-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.5rem;
    min-width: 0;
    font-size: var(--sl-text-xs);
  }

  .dep-name {
    overflow: hidden;
    color: var(--sl-color-text-accent);
    text-decoration: none;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .dep-name:hover {
    text-decoration: underline;
  }

  .dep-name.plain {
    color: var(--sl-color-text);
  }

  .dep-range {
    flex: none;
    max-width: 50%;
    overflow: hidden;
    color: var(--sl-color-gray-3);
    font-family: var(--sl-font-mono);
    font-size: var(--sl-text-xs);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }

  .maintainer-list {
    display: grid;
    gap: 0.2rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .maintainer-list a,
  .maintainer-list span {
    color: var(--sl-color-text-accent);
    font-family: var(--sl-font-mono);
    font-size: var(--sl-text-xs);
    text-decoration: none;
    overflow-wrap: anywhere;
  }

  .maintainer-list span {
    color: var(--sl-color-gray-2);
  }

  .maintainer-list a:hover {
    text-decoration: underline;
  }

  /* Skeleton placeholders reuse the hairline/surface tokens and shimmer while
     the catalog or a package document is loading. */
  .skeleton {
    display: block;
    background: linear-gradient(
      90deg,
      var(--sl-color-gray-6) 0%,
      color-mix(in oklab, var(--sl-color-gray-6) 55%, var(--sl-color-gray-4)) 50%,
      var(--sl-color-gray-6) 100%
    );
    background-size: 200% 100%;
    animation: skeleton-shimmer 1.4s linear infinite;
  }

  @keyframes skeleton-shimmer {
    from {
      background-position: 200% 0;
    }
    to {
      background-position: -200% 0;
    }
  }

  .skeleton-results {
    pointer-events: none;
  }

  .skeleton-row {
    min-height: 7.2rem;
  }

  .skeleton-title {
    height: 1.5rem;
  }

  .skeleton-line {
    height: 0.8rem;
  }

  .skeleton-chips {
    display: flex;
    gap: 0.3rem;
    margin-top: 0.15rem;
  }

  .skeleton-chip {
    width: 3.8rem;
    height: 1.25rem;
  }

  .skeleton-small {
    height: 0.75rem;
  }

  .skeleton-button {
    width: 3.6rem;
    height: 1.4rem;
  }

  .skeleton-heading {
    width: min(18rem, 65%);
    height: 2.4rem;
  }

  .skeleton-byline {
    width: 10rem;
    height: 0.85rem;
  }

  .skeleton-stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr));
    gap: 0.8rem 1rem;
    margin-top: 0.25rem;
    padding: 0.85rem 0;
    border-block: 1px solid var(--sl-color-hairline);
  }

  .skeleton-stats div {
    display: grid;
    gap: 0.25rem;
  }

  .skeleton-stat-label {
    width: 55%;
    height: 0.65rem;
  }

  .skeleton-stat-value {
    width: 80%;
    height: 0.9rem;
  }

  .skeleton-install {
    height: 2.4rem;
  }

  .skeleton-artifact {
    height: 4.8rem;
  }

  .skeleton-side-card {
    display: grid;
    gap: 0.55rem;
    padding-inline-start: 1.05rem;
  }

  .skeleton-side-title {
    width: 42%;
    height: 0.75rem;
  }

  .skeleton-side-row {
    width: 88%;
    height: 1.55rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .skeleton {
      animation: none;
      background: var(--sl-color-gray-6);
    }

    .sei-browser *,
    .sei-browser *::before,
    .sei-browser *::after {
      transition-duration: 0.01ms !important;
    }
  }

  @media (max-width: 40rem) {
    .name {
      font-size: var(--sl-text-base);
    }

    .row-side {
      align-items: flex-end;
    }
  }
</style>
