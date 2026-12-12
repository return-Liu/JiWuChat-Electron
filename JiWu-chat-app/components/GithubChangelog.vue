<template>
  <div class="github-changelog">
    <!-- 加载状态 -->
    <div v-if="loading" class="state-box">
      <span class="spinner"></span>
      <span>正在加载更新日志...</span>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="state-box">
      <p>{{ error }}</p>
      <button class="retry-btn" @click="loadReleases">重试</button>
    </div>

    <!-- 空状态 -->
    <div v-else-if="releases.length === 0" class="state-box">
      <p>暂无发布版本</p>
    </div>

    <!-- 三栏布局 -->
    <div v-else class="changelog-layout">
      <!-- 左侧：版本列表（按主版本分组） -->
      <aside class="version-sidebar">
        <div class="sidebar-head">
          <span class="sidebar-title">版本列表</span>
          <span class="sidebar-count">{{ releases.length }}</span>
        </div>
        <div v-for="g in versionGroups" :key="g.major" class="version-group">
          <div class="version-group-label">{{ g.label }}</div>
          <ul class="version-nav">
            <li
              v-for="r in g.releases"
              :key="r.version"
              class="version-item"
              :class="{ active: selectedTag === r.version }"
              @click="selectRelease(r.version)"
            >
              <span class="version-tag">{{ r.version }}</span>
              <span v-if="r.version === releases[0]?.version" class="version-latest">最新</span>
              <span class="version-date">{{ formatDate(r.releaseDate || r.createdAt) }}</span>
            </li>
          </ul>
        </div>
      </aside>

      <!-- 中间：版本内容（结构化渲染） -->
      <main ref="scrollRef" class="release-main" @scroll="onScroll">
        <div v-if="currentRelease" class="release-content">
          <header class="release-header">
            <h2 class="release-title">{{ releaseTitle }}</h2>
            <div class="release-meta">
              <span class="release-version">v{{ currentRelease.version.replace(/^v/, "") }}</span>
              <span v-if="currentRelease.isImportant" class="release-important">重要更新</span>
              <span class="release-date">{{
                formatDate(currentRelease.releaseDate || currentRelease.createdAt)
              }}</span>
            </div>
          </header>

          <!-- 导语 -->
          <p v-if="handwritten.intro" class="release-intro">{{ handwritten.intro }}</p>

          <!-- 手写：更新说明（GitHub commit 风格） -->
          <section v-if="handwritten.summary.length > 0" id="summary" class="category">
            <h3 class="category-title">更新说明</h3>
            <div v-for="(sec, si) in handwritten.summary" :key="si" class="commit-group">
              <h4 v-if="sec.heading" class="commit-group-heading">{{ sec.heading }}</h4>
              <ul class="commit-list">
                <li v-for="(item, ii) in sec.bullets" :key="ii" class="commit-item">
                  <span class="commit-node" aria-hidden="true"></span>
                  <div class="commit-body">
                    <span v-if="item.bold" class="commit-title">{{ item.bold }}</span>
                    <span v-if="item.text" class="commit-desc">{{ item.text }}</span>
                  </div>
                </li>
              </ul>
            </div>
          </section>

          <!-- 手写：后续计划 -->
          <section v-if="handwritten.plans.length > 0" id="plans" class="category">
            <h3 class="category-title">后续计划</h3>
            <ul class="bullet-list">
              <li v-for="(p, pi) in handwritten.plans" :key="pi" class="bullet-item">{{ p }}</li>
            </ul>
          </section>

          <!-- 自定义大标题分区（内容块编辑器产出） -->
          <section
            v-for="(sec, si) in customSections"
            :key="`custom-${si}`"
            :id="`section-${si}`"
            class="category"
          >
            <h3 class="category-title">{{ sec.heading }}</h3>
            <p v-for="(para, pi) in sec.paragraphs" :key="`p-${pi}`" class="section-paragraph">
              {{ para }}
            </p>
            <ul v-if="sec.bullets.length > 0" class="bullet-list">
              <li v-for="(b, bi) in sec.bullets" :key="`b-${bi}`" class="bullet-item">
                <strong v-if="b.bold">{{ b.bold }}：</strong>{{ b.text }}
              </li>
            </ul>
          </section>

          <!-- 下载 -->
          <section v-if="downloadGroups.length > 0" id="downloads" class="category">
            <h3 class="category-title">下载</h3>

            <div class="download-grid">
              <div v-for="g in downloadGroups" :key="g.platform" class="download-card">
                <div class="download-card-head">
                  <span class="download-platform">{{ g.platform }}</span>
                  <span class="download-card-count">{{ g.items.length }} 个</span>
                </div>
                <a
                  v-for="(d, di) in g.items"
                  :key="di"
                  class="download-row"
                  :href="d.url || undefined"
                  :target="d.url ? '_blank' : undefined"
                  :rel="d.url ? 'noopener noreferrer' : undefined"
                  :title="d.name"
                >
                  <span class="download-row-main">
                    <span class="download-row-desc">{{
                      stripPlatformName(d.platform) || d.platform
                    }}</span>
                    <span v-if="extOf(d.name)" class="download-row-ext">{{ extOf(d.name) }}</span>
                  </span>
                  <span class="download-row-action">
                    <svg
                      viewBox="0 0 24 24"
                      width="13"
                      height="13"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M12 4v10" />
                      <path d="m7.5 10 4.5 5 4.5-5" />
                      <path d="M4 19h16" />
                    </svg>
                    下载
                  </span>
                </a>
              </div>
            </div>

            <p class="download-tip">
              其他版本可在
              <a
                :href="`https://github.com/return-Liu/JiWuChat-Electron/releases/tag/v${currentRelease.version.replace(/^v/, '')}`"
                target="_blank"
                rel="noopener noreferrer"
                >Release 页面</a
              >
              下载，变更明细见
              <a
                :href="`https://github.com/return-Liu/JiWuChat-Electron/compare/v${currentRelease.version.replace(/^v/, '')}...main`"
                target="_blank"
                rel="noopener noreferrer"
                >Full Changelog</a
              >
            </p>

            <p class="download-thanks">感谢大家的支持！❤️（Star ⭐ Fork 🍴 Issue 💬...）</p>
          </section>

          <!-- 翻页 -->
          <nav class="release-pager">
            <a v-if="prevRelease" class="pager-link" @click="goPrev">
              <span class="pager-dir">上一版本</span>
              <span class="pager-version">{{ prevRelease.version }}</span>
            </a>
            <span v-else class="pager-placeholder"></span>
            <a v-if="nextRelease" class="pager-link pager-next" @click="goNext">
              <span class="pager-dir">下一版本</span>
              <span class="pager-version">{{ nextRelease.version }}</span>
            </a>
            <span v-else class="pager-placeholder"></span>
          </nav>
        </div>
      </main>

      <!-- 右侧：目录 -->
      <aside class="toc-sidebar">
        <h3 class="sidebar-title">目录</h3>
        <ul v-if="tocItems.length > 0" class="toc-nav">
          <li
            v-for="(item, idx) in tocItems"
            :key="idx"
            class="toc-item"
            :class="{ active: activeToc === item.id }"
            @click="scrollToHeading(item.id)"
          >
            <span class="toc-marker"></span>
            {{ item.text }}
          </li>
        </ul>
        <p v-else class="toc-empty">本版本无目录</p>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, nextTick, watch, ref, onBeforeUnmount } from "vue";
import { useUpdateLogs } from "../composables/useUpdateLogs";

const props = defineProps<{ version?: string }>();
const emit = defineEmits<{ versionChange: [version: string] }>();

const {
  sortedLogs: releases,
  loading,
  error,
  selectedVersion: selectedTag,
  currentLog: currentRelease,
  handwritten,
  load: loadReleases,
  selectVersion,
} = useUpdateLogs(props.version);

/** 中间滚动容器引用 */
const scrollRef = ref<HTMLElement | null>(null);
/** 当前高亮的目录项 id */
const activeToc = ref<string>("");

/** 切换版本并通知父组件更新路由 */
function selectRelease(version: string) {
  selectVersion(version);
  emit("versionChange", version);
}

/** 路由版本号变化（浏览器前进/后退）时同步选中版本 */
watch(
  () => props.version,
  (v) => {
    if (v && v !== selectedTag.value) {
      selectVersion(v);
    }
  },
);

/** 左侧版本分组：按主版本号分组，标签用「最老版本 - 最新版本」范围，升序展示 */
const versionGroups = computed(() => {
  const map = new Map<number, { major: number; releases: typeof releases.value }>();
  for (const r of releases.value) {
    const major = parseInt(r.version.replace(/^v?/, "").split(".")[0], 10) || 0;
    if (!map.has(major)) {
      map.set(major, { major, releases: [] });
    }
    map.get(major)!.releases.push(r);
  }
  return [...map.values()]
    .sort((a, b) => a.major - b.major)
    .map((g) => {
      const newest = g.releases[0]?.version ?? "";
      const oldest = g.releases[g.releases.length - 1]?.version ?? "";
      const label = oldest && oldest !== newest ? `${oldest} - ${newest}` : newest;
      return { major: g.major, label, releases: g.releases };
    });
});

/** 自定义大标题分区：排除已结构化渲染的「更新说明 / 后续计划 / 下载」 */
const RESERVED_HEADINGS = new Set(["更新说明", "后续计划", "下载"]);
const customSections = computed(() =>
  handwritten.value.sections.filter((sec) => sec.heading && !RESERVED_HEADINGS.has(sec.heading)),
);

/** 下载项按平台分组，供卡片化展示 */
const PLATFORM_ORDER = ["Windows", "macOS", "Linux", "其他"];
const downloadGroups = computed(() => {
  const groups: { platform: string; items: typeof handwritten.value.downloads }[] = [];
  for (const item of handwritten.value.downloads) {
    const platform = /^windows/i.test(item.platform)
      ? "Windows"
      : /^mac\s*os|^macintosh/i.test(item.platform)
        ? "macOS"
        : /^linux/i.test(item.platform)
          ? "Linux"
          : "其他";
    let group = groups.find((g) => g.platform === platform);
    if (!group) {
      group = { platform, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups.sort(
    (a, b) => PLATFORM_ORDER.indexOf(a.platform) - PLATFORM_ORDER.indexOf(b.platform),
  );
});

/** 去掉平台说明里的平台名，如「Windows x64 安装程序」→「x64 安装程序」 */
const stripPlatformName = (label: string): string =>
  (label || "").replace(/^(windows|mac\s*os|macintosh|linux)[\s:：-]*/i, "").trim();

/** 取安装包后缀作为格式徽章 */
const extOf = (name: string): string => {
  const matched = (name || "").match(/\.([a-z0-9]{1,8})$/i);
  return matched ? matched[1].toUpperCase() : "";
};

/** 右侧目录：更新说明 + 后续计划 + 下载 + 自定义分区 */
const tocItems = computed(() => {
  const items: { id: string; text: string }[] = [];
  if (handwritten.value.summary.length > 0) {
    items.push({ id: "summary", text: "更新说明" });
  }
  if (handwritten.value.plans.length > 0) {
    items.push({ id: "plans", text: "后续计划" });
  }
  if (handwritten.value.downloads.length > 0) {
    items.push({ id: "downloads", text: "下载" });
  }
  customSections.value.forEach((sec, si) => {
    if (sec.heading) items.push({ id: `section-${si}`, text: sec.heading });
  });
  return items;
});

/** 版本标题（后端 title 已为干净的「X.X.X 版本说明」） */
const releaseTitle = computed(() => {
  const title = currentRelease.value?.title || "";
  if (title) return title;
  return `${currentRelease.value?.version?.replace(/^v(?=\d)/, "") || ""} 版本说明`;
});

/** 翻页：当前版本在降序列表中的位置，上一页=更旧，下一页=更新 */
const currentIndex = computed(() =>
  releases.value.findIndex((r) => r.version === selectedTag.value),
);
const prevRelease = computed(() => releases.value[currentIndex.value + 1] ?? null);
const nextRelease = computed(() => releases.value[currentIndex.value - 1] ?? null);

const goPrev = () => {
  if (prevRelease.value) selectRelease(prevRelease.value.version);
};
const goNext = () => {
  if (nextRelease.value) selectRelease(nextRelease.value.version);
};

onMounted(() => {
  loadReleases();
});

onBeforeUnmount(() => {
  // 清理滚动监听（如后续使用 addEventListener）
});

/** 格式化日期（年月日） */
const formatDate = (date: string): string => {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** 点击目录：滚动到对应分区 */
const scrollToHeading = async (id: string) => {
  await nextTick();
  const container = scrollRef.value;
  const el = document.getElementById(id);
  if (!container || !el) return;
  // 计算元素相对滚动容器的偏移，避免 scrollIntoView 影响外层页面
  const top = el.offsetTop - container.offsetTop - 8;
  container.scrollTo({ top, behavior: "smooth" });
  activeToc.value = id;
};

/** 滚动时实时高亮当前分区 */
const onScroll = () => {
  const container = scrollRef.value;
  if (!container) return;
  const ids = tocItems.value.map((t) => t.id);
  if (ids.length === 0) return;

  // 以容器顶部下方 1/3 处作为判定线
  const judgeLine = container.scrollTop + container.clientHeight / 3;
  let current = ids[0];
  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el) continue;
    const top = el.offsetTop - container.offsetTop;
    if (top <= judgeLine) {
      current = id;
    } else {
      break;
    }
  }
  // 触底时高亮最后一项
  if (container.scrollTop + container.clientHeight >= container.scrollHeight - 2) {
    current = ids[ids.length - 1];
  }
  activeToc.value = current;
};

/** 版本切换后：重置滚动位置与目录高亮 */
watch(
  () => selectedTag.value,
  async () => {
    await nextTick();
    if (scrollRef.value) {
      scrollRef.value.scrollTop = 0;
    }
    activeToc.value = tocItems.value[0]?.id ?? "";
  },
);
</script>

<style scoped>
.github-changelog {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-secondary, #fff);
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 18px;
  box-shadow: 0 4px 20px rgba(17, 24, 39, 0.04);
}

.state-box {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--text-secondary, #6b7280);
  padding: 40px;
}

.spinner {
  width: 24px;
  height: 24px;
  border: 3px solid var(--border-color, #e5e7eb);
  border-top-color: #0969da;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.retry-btn {
  padding: 6px 16px;
  border: 1px solid var(--border-color, #e5e7eb);
  background: var(--bg-secondary, #fff);
  border-radius: 6px;
  cursor: pointer;
  color: var(--text-primary, #111827);
}

.retry-btn:hover {
  background: var(--bg-hover, #f3f4f6);
}

/* 三栏布局 */
.changelog-layout {
  flex: 1;
  display: flex;
  overflow: hidden;
}

/* 左侧版本列表 */
.version-sidebar {
  width: 240px;
  flex-shrink: 0;
  padding: 18px 12px;
  border-right: 1px solid var(--border-color, #e5e7eb);
  background: var(--bg-tertiary, #fafbfc);
  overflow-y: auto;
}

.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px 12px;
}

.sidebar-title {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary, #6b7280);
}

.sidebar-count {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(93, 51, 246, 0.1);
  font-size: 11px;
  font-weight: 600;
  color: #5d33f6;
}

.version-group {
  margin-bottom: 16px;
}

.version-group:last-child {
  margin-bottom: 0;
}

.version-group-label {
  padding: 0 8px;
  margin-bottom: 6px;
  font-size: 11px;
  font-weight: 700;
  color: var(--text-secondary, #9ca3af);
  letter-spacing: 0.4px;
}

.version-nav {
  list-style: none;
  padding: 0;
  margin: 0;
}

.version-item {
  position: relative;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 9px 10px;
  margin-bottom: 4px;
  border-radius: 10px;
  cursor: pointer;
  transition:
    background 0.2s,
    box-shadow 0.2s;
}

.version-item:hover {
  background: var(--bg-hover, #f3f4f6);
}

.version-item.active {
  background: var(--bg-secondary, #fff);
  box-shadow: 0 1px 4px rgba(17, 24, 39, 0.08);
}

.version-item.active::before {
  content: "";
  position: absolute;
  left: 0;
  top: 9px;
  bottom: 9px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: #5d33f6;
}

.version-tag {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary, #111827);
}

.version-item.active .version-tag {
  color: #5d33f6;
}

.version-latest {
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(93, 51, 246, 0.12);
  font-size: 10px;
  line-height: 16px;
  font-weight: 600;
  color: #5d33f6;
}

.version-date {
  width: 100%;
  font-size: 11px;
  color: var(--text-secondary, #9ca3af);
}

/* 中间内容 */
.release-main {
  flex: 1;
  overflow-y: auto;
  padding: 28px 36px 40px;
  scroll-behavior: smooth;
}

.release-content {
  max-width: 740px;
  margin: 0 auto;
}

.release-header {
  padding-bottom: 16px;
  margin-bottom: 18px;
  border-bottom: 1px solid var(--border-color, #e5e7eb);
}

.release-title {
  margin: 0 0 10px;
  font-size: 25px;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: 0.2px;
  color: var(--text-primary, #111827);
}

.release-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.release-version {
  padding: 2px 10px;
  border-radius: 8px;
  background: rgba(93, 51, 246, 0.1);
  font-size: 12px;
  font-weight: 600;
  color: #5d33f6;
}

.release-important {
  padding: 2px 9px;
  border-radius: 8px;
  background: rgba(255, 77, 79, 0.12);
  font-size: 11px;
  font-weight: 500;
  color: #ff4d4f;
}

.release-date {
  font-size: 12px;
  color: var(--text-secondary, #9ca3af);
}

/* 导语 */
.release-intro {
  margin: 0 0 22px;
  padding: 12px 16px;
  border-left: 3px solid #5d33f6;
  border-radius: 0 10px 10px 0;
  background: var(--bg-tertiary, #f6f8fa);
  font-size: 14px;
  line-height: 1.75;
  color: var(--text-secondary, #374151);
}

/* 更新说明：GitHub commit 风格 */
.commit-group {
  margin-bottom: 20px;
}

.commit-group:last-child {
  margin-bottom: 0;
}

.commit-group-heading {
  margin: 12px 0 10px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary, #111827);
}

.commit-list {
  list-style: none;
  padding: 0;
  margin: 0;
  position: relative;
}

/* 左侧竖线 */
.commit-list::before {
  content: "";
  position: absolute;
  left: 5px;
  top: 6px;
  bottom: 6px;
  width: 2px;
  background: var(--border-color, #e5e7eb);
}

.commit-item {
  position: relative;
  display: flex;
  gap: 14px;
  padding: 8px 0;
}

.commit-node {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  width: 12px;
  height: 12px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--bg-primary, #fff);
  border: 2px solid #5d33f6;
  box-sizing: border-box;
  transition:
    background 0.2s,
    box-shadow 0.2s;
}

.commit-item:hover .commit-node {
  background: #5d33f6;
  box-shadow: 0 0 0 4px rgba(93, 51, 246, 0.15);
}

.commit-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.commit-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary, #111827);
}

.commit-desc {
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-secondary, #6b7280);
}

/* 后续计划 / 通用列表 */
.handwritten-section {
  margin-bottom: 16px;
}

.handwritten-section:last-child {
  margin-bottom: 0;
}

.handwritten-heading {
  margin: 12px 0 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary, #111827);
}

.bullet-list {
  list-style: disc;
  padding-left: 20px;
  margin: 8px 0;
}

.bullet-item {
  margin: 6px 0;
  font-size: 14px;
  line-height: 1.7;
  color: var(--text-primary, #111827);
}

.section-paragraph {
  margin: 8px 0;
  font-size: 14px;
  line-height: 1.7;
  color: var(--text-primary, #111827);
}

/* 分区 */
.category {
  margin-bottom: 28px;
  scroll-margin-top: 12px;
}

.category-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 14px;
  padding: 0;
  border: none;
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary, #111827);
}

.category-title::before {
  content: "";
  flex-shrink: 0;
  width: 3px;
  height: 15px;
  border-radius: 2px;
  background: #5d33f6;
}

/* 下载：平台分组卡片 */
.download-tip {
  margin: 14px 0 0;
  font-size: 12px;
  line-height: 1.7;
  color: var(--text-secondary, #6b7280);
}

.download-tip a {
  color: #5d33f6;
  text-decoration: none;
}

.download-tip a:hover {
  text-decoration: underline;
}

.download-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
}

.download-card {
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 12px;
  overflow: hidden;
  background: var(--bg-secondary, #fff);
}

.download-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--bg-tertiary, #f6f8fa);
}

.download-platform {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary, #111827);
}

.download-card-count {
  font-size: 11px;
  color: var(--text-secondary, #9ca3af);
}

.download-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px;
  border-top: 1px solid var(--border-color, #e5e7eb);
  text-decoration: none;
  transition: background 0.2s;
}

.download-row:first-of-type {
  border-top: none;
}

.download-row:hover {
  background: rgba(93, 51, 246, 0.05);
}

.download-row-main {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
}

.download-row-desc {
  font-size: 13px;
  line-height: 1.45;
  color: var(--text-primary, #374151);
}

.download-row-ext {
  flex-shrink: 0;
  padding: 0 5px;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 4px;
  background: var(--bg-tertiary, #f6f8fa);
  font-size: 10px;
  line-height: 16px;
  color: var(--text-secondary, #9ca3af);
  font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
}

.download-row-action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  padding: 3px 8px;
  border-radius: 6px;
  background: rgba(93, 51, 246, 0.08);
  font-size: 12px;
  font-weight: 500;
  color: #5d33f6;
  transition: all 0.2s;
}

.download-row:hover .download-row-action {
  background: #5d33f6;
  color: #fff;
}

.download-thanks {
  margin: 14px 0 0;
  font-size: 13px;
  color: var(--text-secondary, #9ca3af);
  text-align: center;
  font-weight: 400;
}

/* 翻页 */
.release-pager {
  display: flex;
  justify-content: space-between;
  align-items: stretch;
  gap: 12px;
  margin-top: 28px;
  padding-top: 18px;
  border-top: 1px solid var(--border-color, #e5e7eb);
}

.pager-link {
  display: inline-flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 14px;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 10px;
  font-size: 13px;
  color: #5d33f6;
  cursor: pointer;
  text-decoration: none;
  transition: all 0.2s;
}

.pager-link:hover {
  border-color: #5d33f6;
  background: rgba(93, 51, 246, 0.04);
}

.pager-next {
  text-align: right;
  align-items: flex-end;
}

.pager-dir {
  font-size: 11px;
  color: var(--text-secondary, #9ca3af);
}

.pager-version {
  font-weight: 600;
}

.pager-placeholder {
  flex: 1;
}

/* 右侧目录 */
.toc-sidebar {
  width: 200px;
  flex-shrink: 0;
  border-left: 1px solid var(--border-color, #e5e7eb);
  padding: 18px 12px;
  overflow-y: auto;
}

.toc-sidebar .sidebar-title {
  display: block;
  padding: 0 8px 12px;
}

.toc-nav {
  list-style: none;
  padding: 0;
  margin: 0;
}

.toc-nav {
  position: relative;
}

.toc-nav::before {
  content: "";
  position: absolute;
  left: 8px;
  top: 6px;
  bottom: 6px;
  width: 1px;
  background: var(--border-color, #e5e7eb);
}

.toc-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.4;
  color: var(--text-secondary, #6b7280);
  cursor: pointer;
  transition:
    color 0.2s,
    background 0.2s;
}

.toc-item:hover {
  color: #5d33f6;
  background: rgba(93, 51, 246, 0.05);
}

.toc-item.active {
  color: #5d33f6;
  background: rgba(93, 51, 246, 0.08);
  font-weight: 600;
}

.toc-marker {
  flex-shrink: 0;
  width: 3px;
  height: 12px;
  border-radius: 2px;
  background: transparent;
  transition: background 0.2s;
}

.toc-item.active .toc-marker {
  background: #5d33f6;
}

.toc-empty {
  padding: 0 8px;
  font-size: 13px;
  color: var(--text-secondary, #9ca3af);
}

/* 响应式 */
@media (max-width: 1180px) {
  .toc-sidebar {
    display: none;
  }
}

@media (max-width: 900px) {
  .version-sidebar {
    width: 180px;
    padding: 14px 8px;
  }

  .release-main {
    padding: 18px 16px 28px;
  }

  .release-title {
    font-size: 21px;
  }

  .download-grid {
    grid-template-columns: 1fr;
  }
}
</style>