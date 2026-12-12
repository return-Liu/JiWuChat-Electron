<template>
  <div v-if="rows.length > 0" class="download-block">
    <div class="download-header">
      <i class="iconfont icon-xiazai download-header-icon"></i>
      <span class="download-header-title">下载说明</span>
      <span class="download-header-count">{{ rows.length }} 个安装包</span>
    </div>

    <div class="download-table" role="table">
      <div class="download-table-head" role="row">
        <span>平台</span>
        <span>架构</span>
        <span>安装包</span>
      </div>

      <a
        v-for="(row, index) in rows"
        :key="`${row.file}-${index}`"
        class="download-table-row"
        :class="{ 'is-disabled': !row.url }"
        :href="row.url || undefined"
        :target="row.url ? '_blank' : undefined"
        :rel="row.url ? 'noopener noreferrer' : undefined"
        :title="row.file"
        role="row"
      >
        <span class="download-cell platform-cell">{{ row.platform }}</span>
        <span class="download-cell arch-cell">{{ row.arch || '—' }}</span>
        <span class="download-cell file-cell">
          <span class="file-name">{{ row.file }}</span>
          <span v-if="row.ext" class="file-ext">{{ row.ext }}</span>
          <svg
            class="file-download-icon"
            viewBox="0 0 24 24"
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
        </span>
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { getFileExt, type DownloadItem } from "../untils/markdownRenderer";

const props = defineProps<{
  items: DownloadItem[];
}>();

const normalizePlatform = (value: string): string => {
  if (/^windows/i.test(value)) return "Windows";
  if (/^(mac\s*os|macintosh|os\s*x)/i.test(value)) return "macOS";
  if (/^linux/i.test(value)) return "Linux";
  if (/^(android|安卓)/i.test(value)) return "Android";
  return value || "其他";
};

const rows = computed(() =>
  (props.items || []).map((item) => {
    const label = (item.label || "").trim();
    const matched = label.match(
      /^(windows|mac\s*os|macintosh|os\s*x|linux|android|安卓)[\s:：-]*(.*)$/i,
    );
    return {
      platform: matched ? normalizePlatform(matched[1]) : normalizePlatform(label),
      arch: matched ? matched[2].replace(/\s+/g, " ").trim() : "",
      file: item.file || "",
      url: item.url || "",
      ext: getFileExt(item.file),
    };
  }),
);
</script>

<style scoped>
.download-block {
  margin-top: 8px;
}

.download-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 9px;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--border-color);
}

.download-header-icon {
  font-size: 15px;
  color: #1890ff;
}

.download-header-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.download-header-count {
  margin-left: auto;
  font-size: 12px;
  color: var(--text-tertiary);
}

.download-table {
  border: 1px solid var(--border-color);
  border-radius: 10px;
  overflow: hidden;
  background: var(--dt-panel-solid, var(--card-bg));
}

.download-table-head,
.download-table-row {
  display: grid;
  grid-template-columns: 92px 88px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
}

.download-table-head {
  background: var(--bg-tertiary);
  color: var(--text-tertiary);
  font-size: 12px;
  font-weight: 600;
}

.download-table-row {
  border-top: 1px solid var(--border-color);
  color: var(--text-primary);
  text-decoration: none;
  transition: background 0.2s ease;
}

.download-table-row:hover {
  background: var(--color-primary-light);
}

.download-cell {
  min-width: 0;
  font-size: 13px;
  line-height: 1.5;
}

.platform-cell {
  font-weight: 600;
}

.arch-cell {
  color: var(--text-secondary);
}

.file-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #1890ff;
}

.file-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-ext {
  flex-shrink: 0;
  padding: 0 5px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background: var(--bg-tertiary);
  color: var(--text-tertiary);
  font-size: 10px;
  line-height: 16px;
  font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
}

.file-download-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  opacity: 0.75;
}

.download-table-row.is-disabled {
  cursor: default;
  opacity: 0.55;
}

.download-table-row.is-disabled:hover {
  background: transparent;
}

@media (max-width: 640px) {
  .download-table-head,
  .download-table-row {
    grid-template-columns: 72px 64px minmax(0, 1fr);
    gap: 6px;
    padding: 8px 10px;
  }

  .download-cell {
    font-size: 12px;
  }
}
</style>
