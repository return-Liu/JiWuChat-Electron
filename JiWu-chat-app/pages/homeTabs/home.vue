<template>
  <a-config-provider :theme="antdTheme">
    <div>
      <section class="welcome-section">
        <div class="brand-header">
          <h1 class="brand-title" aria-label="极物聊天 JiwuChat">极物聊天</h1>
        </div>

        <div class="welcome-content">
          <span class="welcome-desc-highlight">一个轻量的聊天软件</span>
          <p class="welcome-desc">
            基于 Electron + Nuxt3 构建，安装包仅约 10 MB，支持 Windows、macOS、Linux 与 Web。
          </p>

          <div class="download-section">
            <div class="download-actions">
              <!-- 下载按钮组 -->
              <div class="download-btn-group">
                <button
                  class="download-btn"
                  @click="handleDownload"
                  :title="currentDownload.tooltip"
                >
                  <windows-outlined class="btn-icon" />
                  <span class="btn-label">{{ currentDownload.label }}</span>
                </button>

                <!-- 分割线 -->
                <div class="download-btn-divider"></div>

                <a-dropdown
                  v-model:open="showPlatformList"
                  :trigger="['click']"
                  placement="bottomRight"
                >
                  <div class="download-btn-arrow">
                    <down-outlined
                      class="arrow-icon"
                      :class="{ 'arrow-rotated': showPlatformList }"
                    />
                  </div>
                  <template #overlay>
                    <a-menu @click="handleMenuClick">
                      <a-menu-item v-for="platform in otherPlatforms" :key="platform.key">
                        {{ platform.filename || platform.label }}
                      </a-menu-item>
                    </a-menu>
                  </template>
                </a-dropdown>
              </div>

              <!-- Web 体验 -->
              <div class="web-badge" @click="openWebLogin">
                <chrome-outlined class="btn-icon" />
                <span>Web体验</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="features-section" id="features">
        <div class="section-header">
          <h3 class="section-title">核心功能</h3>
        </div>
        <div class="features-grid">
          <div
            v-for="(feature, index) in FEATURES"
            :key="index"
            class="feature-card"
            :class="`feature-card--${COLOR_SCHEMES[index % COLOR_SCHEMES.length].name}`"
          >
            <div class="feature-card-inner">
              <div class="feature-icon-wrapper">
                <div class="feature-icon" :style="getFeatureIconStyle(index, isDarkTheme)">
                  <i :class="['iconfont', FEATURE_ICONS[index]]"></i>
                </div>
              </div>
              <div class="feature-content">
                <h4 class="feature-title">{{ feature.title }}</h4>
                <p class="feature-desc">{{ feature.desc }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </a-config-provider>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import {
  Dropdown as ADropdown,
  Menu as AMenu,
  MenuItem as AMenuItem,
  ConfigProvider as AConfigProvider,
  theme,
} from "ant-design-vue";
import { WindowsOutlined, ChromeOutlined, DownOutlined } from "@ant-design/icons-vue";
import {
  COLOR_SCHEMES,
  FEATURE_ICONS,
  FEATURES,
  getFeatureIconStyle,
} from "../../untils/homePageData";
import type { DownloadPlatform } from "../../types/untilsTypes";

const props = defineProps<{
  isDarkTheme: boolean;
}>();

/** antd 主题：跟随 isDarkTheme 切换亮色 / 暗色 */
const antdTheme = computed(() => ({
  algorithm: props.isDarkTheme ? theme.darkAlgorithm : theme.defaultAlgorithm,
  token: {
    colorPrimary: "#5d33f6",
    borderRadius: 10,
    fontSize: 14,
  },
}));

/* --------------------------------------------------------------------------
 * 下载 / 平台切换
 * ------------------------------------------------------------------------ */
const showPlatformList = ref<boolean>(false);

const runtimeConfig = useRuntimeConfig();
const VERSION = `v${runtimeConfig.public.appVersion}`;
const GITHUB_REPO_URL = "https://github.com/return-Liu/JiWuChat-Electron";

function buildDownloadUrl(filename: string): string {
  return `${GITHUB_REPO_URL}/releases/download/${VERSION}/${filename}`;
}

function buildFileName(suffix: string): string {
  const version = runtimeConfig.public.appVersion;
  return `JiwuChat_${version}${suffix}-setup.exe`;
}

const defaultFileName = buildFileName("_x64");
const currentDownload: DownloadPlatform = {
  key: "default",
  label: "Windows",
  filename: defaultFileName,
  tooltip: buildDownloadUrl(defaultFileName),
  downloadUrl: buildDownloadUrl(defaultFileName),
  arch: "x64",
};

const otherPlatforms: DownloadPlatform[] = [
  {
    key: "default",
    label: "Windows",
    filename: buildFileName("_x64"),
    tooltip: buildDownloadUrl(buildFileName("_x64")),
    downloadUrl: buildDownloadUrl(buildFileName("_x64")),
    arch: "x64",
  },
];

function handleDownload(): void {
  const url = currentDownload.downloadUrl;
  if (url && url !== "#") window.open(url, "_blank");
}

function handleMenuClick({ key }: { key: string | number }): void {
  const platform = otherPlatforms.find((p) => p.key === key);
  if (!platform) return;
  const url = platform.downloadUrl;
  if (url && url !== "#") window.open(url, "_blank");
}

function openWebLogin(): void {
  if (typeof window === "undefined") return;
  window.open("/login", "_blank");
}
</script>

<style scoped>
/* ==========================================================================
 * 阿里巴巴普惠体 3.0 @font-face 声明
 * ======================================================================== */
@font-face {
  font-family: "Alibaba PuHuiTi";
  src: url("./font/AlibabaPuHuiTi/AlibabaPuHuiTi-3-115-Black.woff2") format("woff2");
  font-weight: 900;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Alibaba PuHuiTi";
  src: url("./font/AlibabaPuHuiTi/AlibabaPuHuiTi-3-85-Bold.woff2") format("woff2");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Alibaba PuHuiTi";
  src: url("./font/AlibabaPuHuiTi/AlibabaPuHuiTi-3-55-Regular.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

/* ==========================================================================
 * 布局
 * ======================================================================== */
.brand-header {
  text-align: center;
  padding: 50px 0 60px;
}

.brand-title {
  margin: 0;
  font-family: "Alibaba PuHuiTi", "Segoe UI", system-ui, sans-serif;
  font-size: 80px;
  font-weight: 900;
  line-height: 1.2;
  letter-spacing: 8px;
  color: var(--text-primary);
  transition: color 0.3s ease;
}

.welcome-section {
  text-align: center;
  padding: 40px 20px 40px;
  margin-bottom: 40px;
}

.welcome-desc-highlight {
  font-size: 20px;
  font-weight: 700;
  font-family: "Courier New", Courier, monospace;
  color: var(--text-primary);
  margin-bottom: 12px;
  transition: color 0.3s ease;
}

.welcome-desc {
  max-width: 700px;
  margin: 0 auto 20px;
  font-size: 16px;
  font-family: "Courier New", Courier, monospace;
  color: var(--text-secondary);
  line-height: 1.6;
  transition: color 0.3s ease;
}

/* ==========================================================================
 * 下载区域
 * ======================================================================== */
.download-section {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 32px auto 16px;
  max-width: 480px;
}

.download-actions {
  display: flex;
  align-items: stretch;
  gap: 10px;
  justify-content: center;
  flex-wrap: nowrap;
}

.download-btn-group {
  display: flex;
  align-items: stretch;
  height: 48px;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  overflow: hidden;
  flex-shrink: 0;
}

.download-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0 18px;
  background: transparent;
  color: var(--text-primary);
  border: none;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  letter-spacing: 0.2px;
  transition: color 0.2s;
}

.download-btn:hover {
  color: #5d33f6;
}

.dark .download-btn:hover {
  color: #8b5cf6;
}

.btn-icon {
  font-size: 16px;
  color: #5d33f6;
}

.dark .btn-icon {
  color: #8b5cf6;
}

.btn-label {
  font-weight: 600;
}

/* 分割线 */
.download-btn-divider {
  width: 1px;
  background: var(--border-color);
  margin: 12px 0;
  align-self: stretch;
}

.download-btn-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 100%;
  cursor: pointer;
  color: var(--text-secondary);
  transition:
    color 0.2s,
    background 0.2s;
}

.download-btn-arrow:hover {
  background: rgba(93, 51, 246, 0.05);
  color: #5d33f6;
}

.dark .download-btn-arrow:hover {
  background: rgba(139, 92, 246, 0.08);
  color: #8b5cf6;
}

/* 箭头旋转 */
.arrow-icon {
  font-size: 11px;
  transition: transform 0.3s cubic-bezier(0.34, 1.2, 0.64, 1);
}

.arrow-icon.arrow-rotated {
  transform: rotate(180deg);
}

/* Web 体验 */
.web-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 18px;
  height: 48px;
  background: rgba(93, 51, 246, 0.05);
  border: 1px solid rgba(93, 51, 246, 0.12);
  border-radius: 10px;
  color: #5d33f6;
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  flex-shrink: 0;
}

.web-badge:hover {
  background: rgba(93, 51, 246, 0.1);
  border-color: rgba(93, 51, 246, 0.25);
}

.dark .web-badge {
  background: rgba(139, 92, 246, 0.08);
  border-color: rgba(139, 92, 246, 0.16);
  color: #8b5cf6;
}

.dark .web-badge:hover {
  background: rgba(139, 92, 246, 0.15);
  border-color: rgba(139, 92, 246, 0.3);
}

/* ==========================================================================
 * 核心功能
 * ======================================================================== */
.features-section {
  margin-bottom: 80px;
  padding: 40px 0;
  content-visibility: auto;
  contain-intrinsic-size: 600px;
}

.section-header {
  text-align: center;
  margin-bottom: 48px;
}

.section-title {
  font-size: 32px;
  font-weight: 900;
  color: var(--text-primary);
  transition: color 0.3s ease;
  font-family: "Alibaba PuHuiTi", Helvetica, sans-serif;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px;
  max-width: 1200px;
  margin: 0 auto;
}

.feature-card {
  position: relative;
  background: var(--card-bg);
  border-radius: 16px;
  border: 1px solid var(--border-color);
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  overflow: hidden;
  cursor: default;
}

.feature-card-inner {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px 20px;
  width: 100%;
  box-sizing: border-box;
}

.feature-icon-wrapper {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  z-index: 1;
}

.feature-icon {
  width: 52px;
  height: 52px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  transition: all 0.3s ease;
  flex-shrink: 0;
}

.feature-icon i {
  font-size: 26px;
  transition: all 0.3s ease;
}

.feature-content {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.feature-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 6px 0;
  transition: color 0.3s ease;
  font-family: "Alibaba PuHuiTi", Helvetica, sans-serif;
  line-height: 1.3;
}

.feature-desc {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.5;
  transition: color 0.3s ease;
  font-weight: 500;
  font-family: "Alibaba PuHuiTi", Helvetica, sans-serif;
  margin: 0;
}

.feature-card--violet .feature-icon i {
  color: #7c3aed;
}
.dark .feature-card--violet .feature-icon {
  background: rgba(124, 58, 237, 0.15);
}
:root:not(.dark) .feature-card--violet .feature-icon {
  background: rgba(124, 58, 237, 0.06);
}

.feature-card--rose .feature-icon i {
  color: #e11d48;
}
.dark .feature-card--rose .feature-icon {
  background: rgba(225, 29, 72, 0.15);
}
:root:not(.dark) .feature-card--rose .feature-icon {
  background: rgba(225, 29, 72, 0.06);
}

.feature-card--amber .feature-icon i {
  color: #d97706;
}
.dark .feature-card--amber .feature-icon {
  background: rgba(217, 119, 6, 0.15);
}
:root:not(.dark) .feature-card--amber .feature-icon {
  background: rgba(217, 119, 6, 0.06);
}

.feature-card--emerald .feature-icon i {
  color: #059669;
}
.dark .feature-card--emerald .feature-icon {
  background: rgba(5, 150, 105, 0.15);
}
:root:not(.dark) .feature-card--emerald .feature-icon {
  background: rgba(5, 150, 105, 0.06);
}

.feature-card--cyan .feature-icon i {
  color: #0891b2;
}
.dark .feature-card--cyan .feature-icon {
  background: rgba(8, 145, 178, 0.15);
}
:root:not(.dark) .feature-card--cyan .feature-icon {
  background: rgba(8, 145, 178, 0.06);
}

.feature-card--indigo .feature-icon i {
  color: #4f46e5;
}
.dark .feature-card--indigo .feature-icon {
  background: rgba(79, 70, 229, 0.15);
}
:root:not(.dark) .feature-card--indigo .feature-icon {
  background: rgba(79, 70, 229, 0.06);
}

.feature-card--fuchsia .feature-icon i {
  color: #c026d3;
}
.dark .feature-card--fuchsia .feature-icon {
  background: rgba(192, 38, 211, 0.15);
}
:root:not(.dark) .feature-card--fuchsia .feature-icon {
  background: rgba(192, 38, 211, 0.06);
}

.feature-card--orange .feature-icon i {
  color: #ea580c;
}
.dark .feature-card--orange .feature-icon {
  background: rgba(234, 88, 12, 0.15);
}
:root:not(.dark) .feature-card--orange .feature-icon {
  background: rgba(234, 88, 12, 0.06);
}

/* ==========================================================================
 * 响应式
 * ======================================================================== */
@media (max-width: 1024px) {
  .features-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .features-grid {
    grid-template-columns: 1fr;
  }

  .brand-title {
    font-size: 56px;
    letter-spacing: 5px;
  }

  .feature-card-inner {
    padding: 20px 18px;
    gap: 14px;
  }
}

@media (max-width: 480px) {
  .brand-title {
    font-size: 40px;
    letter-spacing: 3px;
  }

  .feature-icon {
    width: 44px;
    height: 44px;
  }

  .feature-icon i {
    font-size: 22px;
  }

  .feature-title {
    font-size: 16px;
  }

  .feature-desc {
    font-size: 13px;
  }

  .feature-card-inner {
    padding: 16px 14px;
    gap: 12px;
  }
}
</style>
