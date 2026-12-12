<template>
  <div v-if="groups.length > 0" class="download-block">
    <div class="download-header">
      <i class="iconfont icon-xiazai download-header-icon"></i>
      <span class="download-header-title">下载</span>
      <span class="download-header-count">{{ items.length }} 个安装包</span>
    </div>

    <div class="download-grid">
      <div v-for="group in groups" :key="group.platform" class="download-card">
        <div class="download-card-head">
          <span class="download-platform">{{ group.platform }}</span>
          <span class="download-platform-count">{{ group.items.length }} 个</span>
        </div>

        <a
          v-for="(item, idx) in group.items"
          :key="idx"
          class="download-row"
          :class="{ 'is-disabled': !item.url }"
          :href="item.url || undefined"
          :target="item.url ? '_blank' : undefined"
          :rel="item.url ? 'noopener noreferrer' : undefined"
          :title="item.file"
        >
          <span class="download-row-main">
            <span class="download-row-desc">{{ stripPlatformPrefix(item.label) || item.label }}</span>
            <span v-if="getFileExt(item.file)" class="download-row-ext">
              {{ getFileExt(item.file) }}
            </span>
          </span>
          <span class="download-row-action">
            <svg
              class="download-row-icon"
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
            下载
          </span>
        </a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import {
  groupDownloads,
  stripPlatformPrefix,
  getFileExt,
  type DownloadItem,
} from "../untils/markdownRenderer";

const props = defineProps<{
  items: DownloadItem[];
}>();

const groups = computed(() => groupDownloads(props.items || []));
</script>

<style scoped>
.download-block {
  margin-top: 6px;
}

.download-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 10px;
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
  font-size: 12px;
  color: var(--text-tertiary);
}

.download-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 10px;
}

.download-card {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  overflow: hidden;
  background: var(--dt-panel-solid, var(--card-bg));
}

.download-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--bg-tertiary);
}

.download-platform {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.download-platform-count {
  font-size: 11px;
  color: var(--text-tertiary);
}

.download-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px;
  border-top: 1px solid var(--border-color);
  text-decoration: none;
  cursor: pointer;
  transition: background 0.2s ease;
}

.download-row:first-of-type {
  border-top: none;
}

.download-row:hover {
  background: var(--color-primary-light);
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
  color: var(--text-primary);
  line-height: 1.45;
}

.download-row-ext {
  flex-shrink: 0;
  padding: 0 5px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background: var(--bg-tertiary);
  font-size: 10px;
  line-height: 16px;
  color: var(--text-tertiary);
  font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
}

.download-row-action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--color-primary-light);
  color: #1890ff;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.download-row-icon {
  width: 13px;
  height: 13px;
}

.download-row:hover .download-row-action {
  background: #1890ff;
  color: #fff;
}

.download-row:hover .download-row-ext {
  border-color: #b3d8ff;
  color: #1890ff;
}

.download-row.is-disabled {
  cursor: default;
  opacity: 0.55;
}

.download-row.is-disabled:hover {
  background: transparent;
}

.download-row.is-disabled:hover .download-row-action {
  background: var(--color-primary-light);
  color: #1890ff;
}

@media (max-width: 768px) {
  .download-grid {
    grid-template-columns: 1fr;
  }

  .download-row {
    padding: 8px 10px;
  }
}
</style>
