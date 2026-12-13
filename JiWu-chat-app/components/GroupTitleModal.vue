<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="group-title-modal-overlay"
      @click.self="handleClose"
    >
      <div class="group-title-modal">
        <div class="modal-header">
          <h3>设置群头衔</h3>
          <button class="close-btn" @click="handleClose">✕</button>
        </div>

        <div class="modal-body">
          <div class="user-info">
            <div class="user-avatar">
              <img :src="userAvatar || defaultAvatar" alt="" />
            </div>
            <div class="user-details">
              <div class="username">{{ username }}</div>
              <div class="current-title" v-if="currentTitle">
                当前头衔：{{ currentTitle }}
              </div>
            </div>
          </div>

          <!-- 头衔类型说明 -->
          <div class="title-type-section">
            <label>头衔说明</label>
            <div class="title-type-info">
              <div class="info-item">
                <span class="info-label">系统头衔：</span>
                <span class="info-desc">根据等级和角色自动显示（如：LV5 初识、LV10 群主）</span>
              </div>
              <div class="info-item">
                <span class="info-label">自定义头衔：</span>
                <span class="info-desc">可设置个性化头衔，优先于系统头衔显示</span>
              </div>
            </div>
          </div>

          <!-- 自定义头衔输入 -->
          <div class="title-input-section">
            <label>自定义头衔（可选）</label>
            <input
              v-model="customTitle"
              type="text"
              class="title-input"
              placeholder="留空则使用系统头衔"
              maxlength="20"
            />
            <div class="char-count">{{ customTitle.length }}/20</div>
          </div>

          <div class="title-preview" v-if="previewBadgeText">
            <div class="preview-label">效果预览</div>
            <div class="preview-content">
              <span class="preview-badge level-badge-combined" :class="previewBadgeClass">
                {{ previewBadgeText }}
              </span>
              <span class="preview-name">{{ username }}</span>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn cancel" @click="handleClose">取消</button>
          <button
            class="btn confirm"
            @click="handleConfirm"
            :disabled="loading"
          >
            {{ loading ? "提交中..." : "确认" }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import request from "../untils/request";
import { message } from "ant-design-vue";
import { useSiderColor } from "../stores/siderColor";
import { getLevelTitle } from "../untils/levelUtils";
import { useGroupLevelBadgeStore } from "../stores/groupLevelBadge";

const siderColorStore = useSiderColor();
const badgeStore = useGroupLevelBadgeStore();

interface Props {
  visible: boolean;
  userId: number | null;
  groupId: number | null;
  currentTitle: string;
  username: string;
  userAvatar?: string;
  userLevel?: number;
  userRole?: string; // 'owner' | 'admin' | 'member'
}

const props = withDefaults(defineProps<Props>(), {
  visible: false,
  userId: null,
  groupId: null,
  currentTitle: "",
  username: "",
  userAvatar: "",
  userLevel: 0,
  userRole: "member",
});

const emit = defineEmits<{
  (e: "update:visible", value: boolean): void;
  (e: "success", newTitle?: string): void;
}>();

const defaultAvatar =
  "https://cube.elemecdn.com/9/c2/f0ee8a3c7c9638a54940382568c9dpng.png";
const customTitle = ref("");
const loading = ref(false);

// 默认头衔名称
const defaultTitleName = computed(() => {
  return getLevelTitle(props.userLevel || 1);
});

// 预览徽章文本
const previewBadgeText = computed(() => {
  const level = props.userLevel || 1;

  // 如果有自定义头衔，显示自定义头衔
  if (customTitle.value.trim()) {
    return `LV${level} ${customTitle.value.trim()}`;
  }

  // 群主/管理员直接显示角色头衔（对应 badge-owner / badge-admin 样式）
  if (props.userRole === "owner") return "群主";
  if (props.userRole === "admin") return "管理员";

  // 默认等级头衔
  return `LV${level} ${defaultTitleName.value}`;
});

// 预览徽章样式类
const previewBadgeClass = computed(() => {
  const level = props.userLevel || 1;
  
  // 确定头衔类型
  let titleType = "default";
  if (customTitle.value.trim()) {
    titleType = "custom";
  } else if (props.userRole === "owner") {
    titleType = "owner";
  } else if (props.userRole === "admin") {
    titleType = "admin";
  }
  
  return badgeStore.getLevelBadgeClass(level, props.userRole, titleType);
});

watch(
  () => props.visible,
  (newVal) => {
    if (newVal) {
      // 初始化自定义头衔输入框
      customTitle.value = props.currentTitle || "";
    }
  },
);

const handleClose = () => {
  emit("update:visible", false);
};

const handleConfirm = async () => {
  try {
    loading.value = true;

    // 如果输入了自定义头衔，则设置；否则清除（使用系统头衔）
    const finalTitle = customTitle.value.trim() || null;

    const response = await request.put(
      `/group/${props.groupId}/members/${props.userId}/title`,
      {
        groupTitle: finalTitle,
      },
    );

    const successMessage = response.data?.message || "头衔设置成功";
    message.success(successMessage);
    emit("success", finalTitle || undefined);
    handleClose();
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || "设置失败";
    message.error(errorMessage);
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped lang="scss">
@import "../assets/scss/level-badge.scss";
.group-title-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.group-title-modal {
  background: var(--dt-panel-solid, var(--card-bg));
  border-radius: 12px;
  width: 420px;
  max-height: 85vh;
  overflow-y: auto;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border-color);
  /* 标题栏固定：内容滚动时标题与关闭按钮始终可见 */
  position: sticky;
  top: 0;
  z-index: 2;
  flex-shrink: 0;
  background: var(--dt-panel-solid, var(--card-bg));
  border-radius: 12px 12px 0 0;
}

.modal-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  color: var(--text-primary);
}

.close-btn {
  width: 28px;
  height: 28px;
  background: transparent;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  font-size: 14px;
  color: var(--text-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  background: var(--bg-tertiary);
}

.modal-body {
  padding: 18px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
  padding: 12px;
  background: var(--bg-tertiary);
  border-radius: 10px;
}

.user-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
}

.user-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-details {
  flex: 1;
}

.username {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 2px;
}

.current-title {
  font-size: 12px;
  color: var(--text-secondary);
}

.title-input-section {
  margin-bottom: 18px;
}

.title-input-section label {
  display: block;
  font-size: 13px;
  color: var(--text-primary);
  margin-bottom: 6px;
  font-weight: 500;
}

.title-input {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 13px;
  outline: none;
}

.title-input:focus {
  border-color: #409eff;
}

.char-count {
  text-align: right;
  font-size: 11px;
  color: var(--text-tertiary);
  margin-top: 4px;
}

/* 头衔类型选择区域 */
.title-type-section {
  margin-bottom: 18px;
}

.title-type-section label {
  display: block;
  font-size: 13px;
  color: var(--text-primary);
  margin-bottom: 6px;
  font-weight: 500;
}

.title-type-info {
  padding: 12px;
  background: var(--bg-tertiary);
  border-radius: 8px;
}

.info-item {
  margin-bottom: 8px;
  line-height: 1.5;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-primary);
}

.info-desc {
  font-size: 12px;
  color: var(--text-secondary);
}

.title-preview {
  padding: 12px;
  background: var(--bg-tertiary);
  border-radius: 10px;
}

.preview-label {
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 10px;
}

.preview-content {
  display: flex;
  align-items: center;
  gap: 8px;
}

.preview-badge {
  font-size: 12px;
  font-weight: 600;
}

.preview-name {
  font-size: 13px;
  color: var(--text-secondary);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 18px;
  border-top: 1px solid var(--border-color);
}

.btn {
  padding: 6px 18px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  border: none;
}

.btn.cancel {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.btn.cancel:hover {
  background: var(--bg-secondary);
}

.btn.confirm {
  background: #409eff;
  color: #fff;
}

.btn.confirm:hover {
  background: #66b1ff;
}

.btn.confirm:disabled {
  background: var(--border-color);
  color: var(--text-tertiary);
  cursor: not-allowed;
}
</style>
