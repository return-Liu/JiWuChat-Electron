<template>
  <div>
    <!-- 主弹窗 -->
    <transition name="modal-fade">
      <div v-if="visible" class="modal-overlay" @click="handleClose">
        <div class="modal-container" @click.stop>
          <!-- 头部 -->
          <div class="modal-header">
            <div class="header-left">
              <i class="iconfont icon-pilianggengxin"></i>
              <span class="header-title">更新公告</span>
            </div>
            <button class="close-btn" @click="handleClose">×</button>
          </div>

          <!-- 内容 -->
          <div class="modal-body">
            <div v-if="loading" class="loading-state">
              <div class="loading-spinner"></div>
              <span>正在加载更新...</span>
            </div>

            <div v-else-if="updateLogs.length > 0" class="update-content">
              <!-- 版本切换 -->
              <div class="version-selector" @click="toggleVersionList">
                <div class="version-selector-left">
                  <i class="iconfont icon-version"></i>
                  <span class="version-selector-label">查看最近更新内容</span>
                </div>
                <div class="version-selector-right">
                  <span class="current-version">{{ currentLog?.version || "" }}</span>
                  <i class="iconfont icon-arrow-down" :class="{ 'is-open': showVersionList }"></i>
                </div>
              </div>

              <!-- 版本下拉列表 -->
              <transition name="slide-down">
                <div v-if="showVersionList" class="version-list">
                  <div
                    v-for="log in updateLogs"
                    :key="log.id"
                    class="version-item"
                    :class="{ active: currentLog && currentLog.id === log.id }"
                    @click="selectVersion(log)"
                  >
                    <div class="version-item-left">
                      <span class="version-item-tag">{{ log.version }}</span>
                      <span v-if="log.isImportant" class="tag-important">重要</span>
                      <span v-if="log.id === updateLogs[0]?.id" class="tag-latest">最新</span>
                    </div>
                    <span class="version-item-date">{{ formatTime(log.createdAt) }}</span>
                  </div>
                </div>
              </transition>

              <!-- 当前选中的版本详情 -->
              <template v-if="currentLog">
                <div class="version-hero">
                  <div class="version-hero-main">
                    <span class="version-badge">v{{ currentLog.version }}</span>
                    <span v-if="currentLog.isImportant" class="version-important">重要更新</span>
                  </div>
                  <span class="update-time">{{ formatTime(currentLog.createdAt) }}</span>
                </div>

                <h2 v-if="currentLog.title" class="update-title">{{ currentLog.title }}</h2>

                <div v-if="currentLog.summary" class="update-summary">
                  {{ currentLog.summary }}
                </div>

                <!-- 封面图展示 -->
                <div v-if="coverImages.length > 0" class="cover-gallery">
                  <img
                    v-for="(img, idx) in coverImages"
                    :key="idx"
                    :src="img"
                    class="cover-gallery-img"
                    @click="openImagePreview(idx)"
                  />
                </div>

                <div class="update-details">
                  <div v-if="parsedContent.before" class="details-content" v-html="renderMarkdown(parsedContent.before)"></div>

                  <UpdateDownloadList
                    v-if="parsedContent.downloads.length > 0"
                    :items="parsedContent.downloads"
                  />

                  <div v-if="parsedContent.after" class="details-content details-content-tail" v-html="renderMarkdown(parsedContent.after)"></div>
                </div>
              </template>
            </div>

            <div v-else class="empty-state">
              <i class="iconfont icon-pilianggengxin"></i>
              <p>暂无更新日志</p>
            </div>
          </div>

          <!-- 底部按钮 -->
          <div class="modal-footer">
            <div class="footer-left">
              <button class="btn-feedback" @click="openFeedback">
                <i class="iconfont icon-yaoqingdaoshi"></i>
                <span>意见反馈</span>
              </button>
            </div>
            <div class="footer-right">
              <button class="btn-default" @click="handleLater">稍后提醒</button>
              <button
                class="btn-primary"
                @click="handleViewAll"
                :disabled="updateLogs.length === 0"
              >
                查看全部
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- 反馈弹窗 -->
    <FeedbackModal v-model:visible="feedbackVisible" :default-type="'update'" />

    <!-- 图片预览组件 -->
    <MediaPreview
      v-model:visible="previewVisible"
      :image="previewImageList"
      :current-media-index="previewIndex"
      @update:current-media-index="previewIndex = $event"
      group-name="版本更新内容封面"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import request from "../untils/request";
import FeedbackModal from "./FeedbackModal.vue";
import MediaPreview from "./MediaPreview.vue";
import UpdateDownloadList from "./UpdateDownloadList.vue";
import { renderMarkdown, splitDownloadSection } from "../untils/markdownRenderer";

const router = useRouter();

const props = defineProps<{
  visible: boolean;
}>();

const emit = defineEmits<{
  "update:visible": [value: boolean];
}>();

const loading = ref(false);
const updateLogs = ref<any[]>([]);
const currentLog = ref<any>(null);
const showVersionList = ref(false);
const feedbackVisible = ref(false);

// 封面图相关
const COVER_SEPARATOR = "|||";
const previewVisible = ref(false);
const previewImageList = ref<string[]>([]);
const previewIndex = ref(0);

// 获取封面图列表
const coverImages = computed(() => {
  const raw = currentLog.value?.coverImage;
  if (!raw || typeof raw !== "string" || raw.trim() === "") return [];
  return raw.split(COVER_SEPARATOR).filter(Boolean);
});

// 拆出下载章节，用列表渲染
const parsedContent = computed(() => splitDownloadSection(currentLog.value?.content));

// 打开图片预览
const openImagePreview = (index: number) => {
  previewImageList.value = coverImages.value;
  previewIndex.value = index;
  previewVisible.value = true;
};

const toggleVersionList = () => {
  showVersionList.value = !showVersionList.value;
};

const selectVersion = (log: any) => {
  currentLog.value = log;
  showVersionList.value = false;
};

const openFeedback = () => {
  feedbackVisible.value = true;
};

const formatTime = (timeStr: string) => {
  if (!timeStr) return "";
  const date = new Date(timeStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) {
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `今天 ${hours}:${minutes}`;
  } else if (days === 1) {
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `昨天 ${hours}:${minutes}`;
  } else {
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    return `${month}月${day}日`;
  }
};

const handleClose = () => {
  showVersionList.value = false;
  emit("update:visible", false);
};

const handleLater = () => {
  if (updateLogs.value.length > 0) {
    localStorage.setItem("lastViewedUpdateVersion", updateLogs.value[0].version);
  }
  emit("update:visible", false);
};

const handleViewAll = () => {
  if (updateLogs.value.length > 0) {
    localStorage.setItem("lastViewedUpdateVersion", updateLogs.value[0].version);
  }
  emit("update:visible", false);
  setTimeout(() => {
    router.push("/versions/latest.html");
  }, 200);
};

const fetchUpdateLogs = async () => {
  try {
    loading.value = true;
    const res = await request.get("/updatelogs");

    let logs = [];
    if (res && res.data) {
      logs = Array.isArray(res.data) ? res.data : res.data?.logs || [];
    }

    logs.sort(
      (a: any, b: any) =>
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
    );

    updateLogs.value = logs;

    if (logs.length > 0) {
      currentLog.value = logs[0];
    }
  } catch (err) {
    console.error("获取更新日志失败:", err);
    updateLogs.value = [];
  } finally {
    loading.value = false;
  }
};

watch(
  () => props.visible,
  (newVal) => {
    if (newVal && updateLogs.value.length === 0) {
      fetchUpdateLogs();
    }
  },
);

onMounted(() => {
  if (props.visible) {
    fetchUpdateLogs();
  }
});

defineExpose({
  fetchUpdateLogs,
});
</script>

<style scoped>
/* 遮罩层 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

/* 弹窗容器 */
.modal-container {
  display: flex;
  flex-direction: column;
  width: 620px;
  max-width: 92%;
  max-height: 86vh;
  background: var(--dt-panel-solid, var(--card-bg));
  border-radius: 18px;
  box-shadow:
    0 24px 64px rgba(0, 0, 0, 0.22),
    0 2px 8px rgba(0, 0, 0, 0.06);
  overflow: hidden;
  animation: modalIn 0.3s cubic-bezier(0.2, 0.8, 0.3, 1);
}

@keyframes modalIn {
  from {
    opacity: 0;
    transform: scale(0.94) translateY(12px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

/* 头部 */
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  padding: 18px 22px;
  border-bottom: 1px solid var(--border-color);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.header-left .iconfont {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 9px;
  background: var(--color-primary-light);
  color: #1890ff;
  font-size: 16px;
}

.header-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 0.2px;
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  font-size: 22px;
  line-height: 1;
  color: var(--text-tertiary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  transition: all 0.2s;
}

.close-btn:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

/* 内容区域 */
.modal-body {
  flex: 1;
  min-height: 0;
  padding: 18px 22px 20px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.modal-body::-webkit-scrollbar {
  width: 6px;
}

.modal-body::-webkit-scrollbar-track {
  background: transparent;
}

.modal-body::-webkit-scrollbar-thumb {
  background: rgba(128, 128, 128, 0.35);
  border-radius: 6px;
}

.modal-body::-webkit-scrollbar-thumb:hover {
  background: rgba(128, 128, 128, 0.55);
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 50px 20px;
  gap: 14px;
  color: var(--text-tertiary);
}

.loading-spinner {
  width: 36px;
  height: 36px;
  border: 3px solid var(--border-color);
  border-top-color: #1890ff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 更新内容 */
.update-content {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* 版本选择器 */
.version-selector {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 12px 9px 14px;
  background: var(--dt-panel-solid, var(--card-bg));
  border: 1px solid var(--border-color);
  border-radius: 12px;
  cursor: pointer;
  user-select: none;
  transition:
    border-color 0.2s ease,
    background 0.2s ease;
}

.version-selector:hover {
  border-color: #1890ff;
  background: var(--bg-tertiary);
}

.version-selector-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.version-selector-left .iconfont {
  font-size: 15px;
  color: #1890ff;
}

.version-selector-label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
}

.version-selector-right {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text-tertiary);
}

.current-version {
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--color-primary-light);
  font-size: 12px;
  font-weight: 600;
  color: #1890ff;
}

.version-selector-right .iconfont {
  font-size: 12px;
  transition: transform 0.3s ease;
  color: var(--text-tertiary);
}

.version-selector-right .iconfont.is-open {
  transform: rotate(180deg);
}

/* 版本下拉列表 */
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.25s ease;
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.version-list {
  background: var(--dt-panel-solid, var(--card-bg));
  border: 1px solid var(--border-color);
  border-radius: 12px;
  overflow: hidden auto;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.12);
  max-height: 240px;
}

.version-list::-webkit-scrollbar {
  width: 6px;
}

.version-list::-webkit-scrollbar-thumb {
  background: rgba(128, 128, 128, 0.35);
  border-radius: 6px;
}

.version-item {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 14px;
  cursor: pointer;
  transition: background 0.2s ease;
  border-bottom: 1px solid var(--border-color);
}

.version-item:last-child {
  border-bottom: none;
}

.version-item:hover {
  background: var(--bg-tertiary);
}

.version-item.active {
  background: var(--color-primary-light);
}

.version-item.active::before {
  content: "";
  position: absolute;
  left: 0;
  top: 8px;
  bottom: 8px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: #1890ff;
}

.version-item-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.version-item-tag {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.tag-important {
  font-size: 10px;
  padding: 1px 8px;
  background: #ff4d4f;
  color: #fff;
  border-radius: 10px;
}

.tag-latest {
  font-size: 10px;
  padding: 1px 8px;
  background: #1890ff;
  color: #fff;
  border-radius: 10px;
}

.version-item-date {
  font-size: 12px;
  color: var(--text-tertiary);
}

/* 版本详情 */
.version-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
}

.version-hero-main {
  display: flex;
  align-items: center;
  gap: 8px;
}

.version-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 8px;
  background: var(--color-primary-light);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.3px;
  color: #1890ff;
}

.version-important {
  padding: 3px 9px;
  border-radius: 8px;
  background: rgba(255, 77, 79, 0.12);
  font-size: 11px;
  font-weight: 500;
  color: #ff4d4f;
}

.update-time {
  font-size: 12px;
  color: var(--text-tertiary);
}

.update-title {
  margin: 12px 0 0;
  font-size: 19px;
  font-weight: 700;
  letter-spacing: 0.2px;
  line-height: 1.45;
  color: var(--text-primary);
}

.update-summary {
  margin: 10px 0 2px;
  padding: 10px 14px;
  border-left: 3px solid #1890ff;
  border-radius: 0 10px 10px 0;
  background: var(--bg-tertiary);
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.7;
}

/* 封面图样式 */
.cover-gallery {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 12px 0 4px;
}

.cover-gallery-img {
  width: calc(50% - 4px);
  max-width: 260px;
  aspect-ratio: 16 / 9;
  border-radius: 10px;
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.cover-gallery-img:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12);
}

/* 更新详情 */
.update-details {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px dashed var(--border-color);
}

/* 更新内容样式 */
.details-content {
  font-size: 13.5px;
  color: var(--text-secondary);
  line-height: 1.75;
}

.details-content :deep(h1),
.details-content :deep(h2),
.details-content :deep(h3) {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 18px 0 8px;
  padding: 0;
  border: none;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--text-primary);
}

.details-content :deep(h1:first-child),
.details-content :deep(h2:first-child),
.details-content :deep(h3:first-child) {
  margin-top: 2px;
}

.details-content :deep(h1)::before,
.details-content :deep(h2)::before,
.details-content :deep(h3)::before {
  content: "";
  flex-shrink: 0;
  width: 3px;
  height: 14px;
  border-radius: 2px;
  background: #1890ff;
}

.details-content :deep(ul) {
  margin: 6px 0 10px;
  padding-left: 0;
  list-style: none;
}

.details-content :deep(li) {
  position: relative;
  margin: 3px 0;
  padding-left: 16px;
  color: var(--text-secondary);
  line-height: 1.75;
}

.details-content :deep(li)::before {
  content: "";
  position: absolute;
  left: 4px;
  top: 10px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #1890ff;
  opacity: 0.75;
}

.details-content :deep(li strong) {
  color: var(--text-primary);
  font-weight: 600;
}

.details-content :deep(p) {
  margin: 6px 0;
  color: var(--text-secondary);
  line-height: 1.75;
}

.details-content :deep(a) {
  color: #1890ff;
  word-break: break-all;
  text-decoration: none;
}

.details-content :deep(a:hover) {
  text-decoration: underline;
}

.details-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 8px 0 12px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow: hidden;
}

.details-content :deep(th),
.details-content :deep(td) {
  padding: 7px 10px;
  border-bottom: 1px solid var(--border-color);
  text-align: left;
  font-size: 12.5px;
  line-height: 1.5;
  vertical-align: middle;
}

.details-content :deep(th) {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  font-weight: 600;
}

.details-content :deep(tr:last-child td) {
  border-bottom: none;
}

.details-content-tail {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed var(--border-color);
}

.details-content-tail :deep(p) {
  margin: 0;
  font-size: 12px;
  color: var(--text-tertiary);
}



/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  gap: 12px;
}

.empty-state p {
  margin: 0;
  font-size: 14px;
  color: var(--text-tertiary);
}

/* 底部按钮 */
.modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  gap: 12px;
  padding: 12px 22px;
  border-top: 1px solid var(--border-color);
  background: var(--bg-tertiary);
}

.footer-left {
  display: flex;
  align-items: center;
}

.footer-right {
  display: flex;
  gap: 10px;
  align-items: center;
}

.btn-feedback {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  background: transparent;
  border: none;
  color: var(--text-tertiary);
  font-size: 13px;
  cursor: pointer;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.btn-feedback:hover {
  color: #1890ff;
  background: var(--color-primary-light);
}

.btn-feedback .iconfont {
  font-size: 15px;
}

.btn-default,
.btn-primary {
  padding: 9px 20px;
  border-radius: 10px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.22s ease;
  border: none;
  font-weight: 500;
}

.btn-default {
  background: transparent;
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
}

.btn-default:hover {
  border-color: #1890ff;
  color: #1890ff;
}

.btn-primary {
  background: #1890ff;
  color: #fff;
}

.btn-primary:hover:not(:disabled) {
  background: #40a9ff;
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.32);
}

.btn-primary:active:not(:disabled) {
  transform: scale(0.98);
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 动画 */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

/* 响应式 */
@media (max-width: 768px) {
  .modal-container {
    width: 100%;
    max-width: 95%;
    max-height: 88vh;
    border-radius: 14px;
  }

  .modal-header {
    padding: 14px 16px;
  }

  .modal-body {
    padding: 14px 16px 16px;
  }

  .header-title {
    font-size: 16px;
  }

  .update-title {
    font-size: 17px;
  }

  .version-selector {
    padding: 8px 12px;
  }

  .version-selector-label {
    font-size: 12px;
  }

  .version-item {
    padding: 8px 12px;
  }

  .modal-footer {
    flex-direction: column-reverse;
    gap: 8px;
    padding: 10px 16px 14px;
  }

  .footer-left {
    width: 100%;
    justify-content: center;
  }

  .footer-right {
    width: 100%;
    justify-content: center;
  }

  .btn-default,
  .btn-primary {
    padding: 8px 20px;
    font-size: 13px;
  }

  .details-content .module-card {
    margin: 12px 0;
  }

  .details-content .module-title {
    padding: 10px 14px;
    font-size: 14px;
  }

  .details-content .module-body {
    padding: 10px 14px 12px;
  }

  .details-content .content-list {
    padding-left: 16px;
  }

  .cover-gallery-img {
    width: calc(50% - 4px);
    max-width: 120px;
  }
}
</style>
