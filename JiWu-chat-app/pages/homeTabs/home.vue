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
              <!-- 下载按钮组 + 版本面板 -->
              <div ref="downloadWrapRef" class="download-wrap">
                <div class="download-btn-group">
                  <button
                    class="download-btn"
                    @click="handleDownload"
                    :title="currentDownload.tooltip"
                  >
                    <download-outlined class="btn-icon" />
                    <span class="btn-label">下载 {{ currentDownload.label }} 版</span>
                  </button>

                  <!-- 分割线 -->
                  <div class="download-btn-divider"></div>

                  <button
                    class="download-btn-arrow"
                    :class="{ 'is-open': showPlatformList }"
                    aria-label="选择其他版本"
                    @click="showPlatformList = !showPlatformList"
                  >
                    <down-outlined
                      class="arrow-icon"
                      :class="{ 'arrow-rotated': showPlatformList }"
                    />
                  </button>
                </div>

                <transition name="platform-pop">
                  <div v-if="showPlatformList" class="platform-panel">
                    <div class="platform-grid">
                      <div v-for="group in platformGroups" :key="group.os" class="platform-group">
                        <div class="platform-group-title">
                          <windows-outlined v-if="group.os === 'windows'" />
                          <apple-outlined v-else-if="group.os === 'mac'" />
                          <svg v-else class="linux-svg" viewBox="0 0 24 24" aria-hidden="true">
                            <path
                              fill="currentColor"
                              d="M12 1.8c-2.2 0-3.9 1.9-3.9 4.3v3.2c-.6 1.1-1.6 2.9-2.3 4.7-.4 1-.7 2-.7 2.7 0 1 .4 1.6 1.2 1.8.5.1 1-.1 1.6-.3.6 1 1.4 1.8 2.4 2.3l-.6 1.5h4.6l-.6-1.5c1-.5 1.8-1.3 2.4-2.3.6.2 1.1.4 1.6.3.8-.2 1.2-.8 1.2-1.8 0-.7-.3-1.7-.7-2.7-.7-1.8-1.7-3.6-2.3-4.7V6.1c0-2.4-1.7-4.3-3.9-4.3Zm-1.5 3.4c.5 0 .9.5.9 1.1s-.4 1.1-.9 1.1-.9-.5-.9-1.1.4-1.1.9-1.1Zm3 0c.5 0 .9.5.9 1.1s-.4 1.1-.9 1.1-.9-.5-.9-1.1.4-1.1.9-1.1ZM12 8c.9 0 1.6.6 1.6 1.3 0 .5-.4.9-.9 1.1l-.7.4-.7-.4c-.5-.2-.9-.6-.9-1.1C10.4 8.6 11.1 8 12 8Z"
                            />
                          </svg>
                          <span>{{ group.title }}</span>
                        </div>

                        <button
                          v-for="platform in group.items"
                          :key="platform.key"
                          class="platform-option"
                          :title="platform.filename"
                          @click="downloadPlatform(platform)"
                        >
                          {{ platform.label }}
                        </button>
                      </div>
                    </div>

                    <button class="platform-footer" @click="openAllReleases">
                      <span>v{{ appVersion }} · 下载极物聊天</span>
                      <arrow-right-outlined />
                    </button>
                  </div>
                </transition>
              </div>

              <!-- 在线体验 -->
              <div class="web-badge" @click="openWebLogin">
                <chrome-outlined class="btn-icon" />
                <span>在线体验</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="features-section" id="features">
        <div class="section-header">
          <h3 class="section-title">核心功能</h3>
          <p class="section-desc">从即时通讯到协同办公，开箱即用的多端能力</p>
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
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import {
  ConfigProvider as AConfigProvider,
  theme,
} from "ant-design-vue";
import {
  WindowsOutlined,
  AppleOutlined,
  ChromeOutlined,
  DownloadOutlined,
  DownOutlined,
  ArrowRightOutlined,
} from "@ant-design/icons-vue";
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
const runtimeConfig = useRuntimeConfig();
const appVersion = runtimeConfig.public.appVersion;
const VERSION = `v${appVersion}`;
const GITHUB_REPO_URL = "https://github.com/return-Liu/JiWuChat-Electron";

const showPlatformList = ref<boolean>(false);
const downloadWrapRef = ref<HTMLElement | null>(null);

function buildDownloadUrl(filename: string): string {
  return `${GITHUB_REPO_URL}/releases/download/${VERSION}/${filename}`;
}

/** 按 electron-builder 的 artifactName 规则生成安装包文件名 */
function buildFileName(arch: string, ext: string, isSetup = false): string {
  const base = `JiwuChat_${appVersion}_${arch}`;
  return isSetup ? `${base}-setup.${ext}` : `${base}.${ext}`;
}

function toPlatform(label: string, filename: string): DownloadPlatform {
  return {
    key: filename,
    label,
    filename,
    tooltip: buildDownloadUrl(filename),
    downloadUrl: buildDownloadUrl(filename),
  };
}

interface PlatformGroup {
  os: "windows" | "mac" | "linux";
  title: string;
  items: DownloadPlatform[];
}

/** 主按钮默认下载 Windows x64 安装程序 */
const currentDownload: DownloadPlatform = toPlatform(
  "Windows",
  buildFileName("x64", "exe", true),
);

const platformGroups: PlatformGroup[] = [
  {
    os: "windows",
    title: "Windows",
    items: [toPlatform("安装程序", buildFileName("x64", "exe", true))],
  },
  {
    os: "mac",
    title: "macOS",
    items: [
      toPlatform("Apple 芯片", buildFileName("arm64", "dmg")),
      toPlatform("Intel 芯片", buildFileName("x64", "dmg")),
    ],
  },
  {
    os: "linux",
    title: "Linux",
    items: [
      toPlatform("AppImage", buildFileName("x64", "AppImage")),
      toPlatform("Debian / Ubuntu", buildFileName("x64", "deb")),
      toPlatform("Fedora / RHEL", buildFileName("x64", "rpm")),
    ],
  },
];

function openDownloadUrl(url: string): void {
  if (!url || url === "#") return;
  window.open(url, "_blank");
  showPlatformList.value = false;
}

function handleDownload(): void {
  openDownloadUrl(currentDownload.downloadUrl);
}

function downloadPlatform(platform: DownloadPlatform): void {
  openDownloadUrl(platform.downloadUrl);
}

function openAllReleases(): void {
  openDownloadUrl(`${GITHUB_REPO_URL}/releases/latest`);
}

function handleClickOutside(event: MouseEvent): void {
  if (!showPlatformList.value) return;
  if (!downloadWrapRef.value?.contains(event.target as Node)) {
    showPlatformList.value = false;
  }
}

onMounted(() => document.addEventListener("click", handleClickOutside));
onBeforeUnmount(() => document.removeEventListener("click", handleClickOutside));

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
  padding: 28px 0 20px;
}

.brand-title {
  margin: 0;
  font-family: "Alibaba PuHuiTi", "Segoe UI", system-ui, sans-serif;
  font-size: 68px;
  font-weight: 900;
  line-height: 1.2;
  letter-spacing: 6px;
  color: var(--text-primary);
  transition: color 0.3s ease;
}

.welcome-section {
  text-align: center;
  padding: 8px 20px 24px;
  margin-bottom: 32px;
}

.welcome-desc-highlight {
  display: inline-block;
  font-size: 17px;
  font-weight: 600;
  font-family: "Alibaba PuHuiTi", "Segoe UI", system-ui, sans-serif;
  color: #5d33f6;
  margin-bottom: 10px;
  letter-spacing: 0.5px;
  transition: color 0.3s ease;
}

.home-dark .welcome-desc-highlight {
  color: #8b5cf6;
}

.welcome-desc {
  max-width: 620px;
  margin: 0 auto 20px;
  font-size: 15px;
  font-family: "Alibaba PuHuiTi", "Segoe UI", system-ui, sans-serif;
  color: var(--text-secondary);
  line-height: 1.75;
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

.download-wrap {
  position: relative;
  z-index: 20;
}

.download-btn-group {
  display: flex;
  align-items: stretch;
  height: 52px;
  background: #5d33f6;
  border: 1px solid #5d33f6;
  border-radius: 12px;
  overflow: hidden;
  flex-shrink: 0;
  box-shadow: 0 8px 20px rgba(93, 51, 246, 0.22);
  transition: box-shadow 0.25s ease;
}

.download-btn-group:hover {
  box-shadow: 0 10px 26px rgba(93, 51, 246, 0.3);
}

.download-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0 20px;
  background: transparent;
  color: #fff;
  border: none;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  letter-spacing: 0.2px;
  transition: opacity 0.2s;
}

.download-btn:hover {
  color: #fff;
  opacity: 0.92;
}

.btn-icon {
  font-size: 16px;
  color: #fff;
}

.home-dark .btn-icon {
  color: #fff;
}

.btn-label {
  font-weight: 600;
}

/* 分割线 */
.download-btn-divider {
  width: 1px;
  background: rgba(255, 255, 255, 0.28);
  margin: 12px 0;
  align-self: stretch;
}

.download-btn-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 100%;
  padding: 0;
  background: transparent;
  border: none;
  cursor: pointer;
  color: rgba(255, 255, 255, 0.85);
  transition:
    color 0.2s,
    background 0.2s;
}

.download-btn-arrow:hover,
.download-btn-arrow.is-open {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}

/* 箭头旋转 */
.arrow-icon {
  font-size: 11px;
  transition: transform 0.3s cubic-bezier(0.34, 1.2, 0.64, 1);
}

.arrow-icon.arrow-rotated {
  transform: rotate(180deg);
}

/* ==========================================================================
 * 版本面板
 * ======================================================================== */
.platform-panel {
  /* 亮色主题默认值 */
  --panel-bg: #ffffff;
  --panel-border: rgba(24, 20, 45, 0.08);
  --panel-shadow: 0 24px 60px rgba(18, 10, 48, 0.14);
  --panel-title: rgba(24, 20, 45, 0.42);
  --panel-text: rgba(24, 20, 45, 0.86);
  --panel-hover-bg: rgba(93, 51, 246, 0.08);
  --panel-hover-text: #4c25d6;
  --panel-footer-bg: rgba(24, 20, 45, 0.04);
  --panel-footer-text: rgba(24, 20, 45, 0.62);
  --panel-footer-hover-bg: rgba(24, 20, 45, 0.075);

  position: absolute;
  top: calc(100% + 12px);
  left: 0;
  z-index: 40;
  width: min(468px, calc(100vw - 40px));
  padding: 18px 18px 12px;
  text-align: left;
  background: var(--panel-bg);
  border: 1px solid var(--panel-border);
  border-radius: 16px;
  box-shadow: var(--panel-shadow);
  transition:
    background 0.25s ease,
    border-color 0.25s ease;
}

/* 暗色主题 */
.home-dark .platform-panel {
  --panel-bg: #17171d;
  --panel-border: rgba(255, 255, 255, 0.08);
  --panel-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
  --panel-title: rgba(255, 255, 255, 0.42);
  --panel-text: rgba(255, 255, 255, 0.92);
  --panel-hover-bg: rgba(255, 255, 255, 0.08);
  --panel-hover-text: #ffffff;
  --panel-footer-bg: rgba(255, 255, 255, 0.06);
  --panel-footer-text: rgba(255, 255, 255, 0.72);
  --panel-footer-hover-bg: rgba(255, 255, 255, 0.1);
}

.platform-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 18px;
  align-items: start;
}

.platform-group {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.platform-group-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 6px 0;
  padding: 0 12px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--panel-title);
}

.platform-group-title .anticon,
.platform-group-title .linux-svg {
  width: 13px;
  height: 13px;
  font-size: 13px;
}

.platform-option {
  display: block;
  width: 100%;
  padding: 10px 12px;
  background: transparent;
  border: none;
  border-radius: 9px;
  font-size: 14.5px;
  font-weight: 500;
  text-align: left;
  color: var(--panel-text);
  cursor: pointer;
  transition:
    background 0.18s ease,
    color 0.18s ease;
}

.platform-option:hover {
  background: var(--panel-hover-bg);
  color: var(--panel-hover-text);
}

.platform-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin-top: 12px;
  padding: 13px 14px;
  background: var(--panel-footer-bg);
  border: none;
  border-radius: 10px;
  font-size: 13.5px;
  color: var(--panel-footer-text);
  cursor: pointer;
  transition:
    background 0.18s ease,
    color 0.18s ease;
}

.platform-footer:hover {
  background: var(--panel-footer-hover-bg);
  color: var(--panel-hover-text);
}

/* 面板展开动画 */
.platform-pop-enter-active,
.platform-pop-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.platform-pop-enter-from,
.platform-pop-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* Web 体验 */
.web-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 20px;
  height: 52px;
  background: rgba(93, 51, 246, 0.06);
  border: 1px solid rgba(93, 51, 246, 0.16);
  border-radius: 12px;
  color: #5d33f6;
  font-weight: 600;
  font-size: 13.5px;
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
  margin-bottom: 72px;
  padding: 24px 0 0;
  content-visibility: auto;
  contain-intrinsic-size: 600px;
}

.section-header {
  text-align: center;
  margin-bottom: 36px;
}

.section-title {
  margin: 0 0 10px;
  font-size: 28px;
  font-weight: 900;
  letter-spacing: 0.5px;
  color: var(--text-primary);
  transition: color 0.3s ease;
  font-family: "Alibaba PuHuiTi", Helvetica, sans-serif;
}

.section-desc {
  margin: 0;
  font-size: 14px;
  color: var(--text-secondary);
  font-family: "Alibaba PuHuiTi", Helvetica, sans-serif;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
  max-width: 1160px;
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

.feature-card:hover {
  border-color: rgba(93, 51, 246, 0.38);
  box-shadow: 0 10px 28px rgba(93, 51, 246, 0.1);
  transform: translateY(-3px);
}

.feature-card-inner {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  padding: 22px 20px 24px;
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
  width: 46px;
  height: 46px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  transition: all 0.3s ease;
  flex-shrink: 0;
}

.feature-icon i {
  font-size: 22px;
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
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 6px 0;
  transition: color 0.3s ease;
  font-family: "Alibaba PuHuiTi", Helvetica, sans-serif;
  line-height: 1.35;
}

.feature-desc {
  font-size: 13.5px;
  color: var(--text-secondary);
  line-height: 1.65;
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
