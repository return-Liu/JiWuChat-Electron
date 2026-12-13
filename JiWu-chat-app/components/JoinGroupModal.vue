<template>
  <transition name="modal-fade">
    <div v-if="visible" class="join-group-modal" @click="handleOverlayClick">
      <div class="modal-dialog" @click.stop>
        <!-- 顶部标题栏 -->
        <div class="modal-header">
          <div class="header-left">
            <h2 class="title">加入群聊</h2>
            <p class="desc">查找群聊并申请加入</p>
          </div>
          <button
            class="btn-close"
            @click="handleClose"
            :disabled="isSubmitting"
          >
            <CloseOutlined />
          </button>
        </div>

        <!-- 内容主体 -->
        <div class="modal-body">
          <!-- 搜索区域 -->
          <div class="search-panel">
            <!-- 与「添加好友」保持一致的输入框外观（原生 input + .form-input 同款样式） -->
            <input
              v-model="groupNumber"
              type="text"
              placeholder="请输入群号码"
              class="search-input"
              :class="{ 'input-error': groupNumberError }"
              @input="handleGroupNumberInput"
            />

            <div
              class="search-feedback"
              v-if="groupNumber || groupNumberError || isSearching"
            >
              <div v-if="isSearching" class="searching">
                <LoadingOutlined class="small-spin" />
                <span>正在搜索群聊信息…</span>
              </div>
              <div v-else-if="groupNumberError" class="error">
                <ExclamationCircleFilled class="feedback-icon error-icon" />
                <span>{{ groupNumberError }}</span>
              </div>
              <div v-else-if="selectedGroupInfo" class="success">
                <CheckCircleFilled class="feedback-icon success-icon" />
                <span>找到群聊：{{ selectedGroupInfo.name }}</span>
              </div>
            </div>
          </div>

          <!-- 搜索结果 -->
          <div
            class="group-list-panel"
            v-if="searchResult && !groupNumberError"
          >
            <div class="panel-header">
              <h3>搜索结果</h3>
            </div>
            <div class="list-container">
              <div
                v-for="item in [searchResult]"
                :key="item.id"
                class="group-item"
                :class="{ active: selectedGroupInfo?.id === item.id }"
                @click="selectGroupFromList(item)"
              >
                <div class="group-item-left">
                  <div class="avatar-box">
                    <img
                      :src="item.avatar || defaultAvatar"
                      alt=""
                      class="avatar"
                    />
                    <div v-if="item.isPrivate" class="private-badge"></div>
                  </div>
                  <div class="group-info">
                    <div class="item-title">
                      <span class="name">{{ item.name }}</span>
                      <div class="tags">
                        <span v-if="item.isPrivate" class="tag private"
                          >私密</span
                        >
                        <span v-if="item.requireApproval" class="tag approval"
                          >需审核</span
                        >
                      </div>
                    </div>
                    <div class="item-info">
                      <span>群号：{{ item.groupNumber }}</span>
                      <span class="count"
                        >{{ item.memberCount || 0 }}/{{
                          item.maxMembers || 1000
                        }}</span
                      >
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 选中群详情 -->
          <div class="group-detail-panel" v-if="selectedGroupInfo">
            <h3 class="panel-header">群聊详情</h3>
            <div class="detail-card">
              <div class="detail-head">
                <img
                  :src="selectedGroupInfo.avatar || defaultAvatar"
                  alt=""
                  class="detail-avatar"
                />
                <div class="base-info">
                  <h4 class="group-name">{{ selectedGroupInfo.name }}</h4>
                  <p class="group-number">
                    群号：{{ selectedGroupInfo.groupNumber }}
                  </p>
                  <div class="detail-tags">
                    <span
                      class="detail-tag"
                      :class="
                        selectedGroupInfo.isPrivate ? 'private' : 'public'
                      "
                    >
                      {{ selectedGroupInfo.isPrivate ? "私密群" : "公开群" }}
                    </span>
                    <span
                      v-if="selectedGroupInfo.requireApproval"
                      class="detail-tag approval"
                      >需审核</span
                    >
                  </div>
                </div>
              </div>

              <div class="detail-info-row">
                <div class="info-item">
                  <span class="info-label">成员人数</span>
                  <span class="info-value"
                    >{{ selectedGroupInfo.memberCount || 0 }}/{{
                      selectedGroupInfo.maxMembers || 1000
                    }}</span
                  >
                </div>
                <div class="info-item">
                  <span class="info-label">群主</span>
                  <span class="info-value">{{
                    selectedGroupInfo.owner?.nickname ||
                    selectedGroupInfo.owner?.id ||
                    "未知"
                  }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">创建时间</span>
                  <span class="info-value">{{
                    selectedGroupInfo.createdAt || "未知"
                  }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">加入方式</span>
                  <span class="info-value">{{
                    selectedGroupInfo.requireApproval
                      ? "管理员审核"
                      : "直接加入"
                  }}</span>
                </div>
              </div>

              <div v-if="selectedGroupInfo.rule" class="announce-section">
                <div class="announce-title">
                  <span>群公告</span>
                </div>
                <div class="announce-content">{{ selectedGroupInfo.rule }}</div>
              </div>
            </div>
          </div>

          <!-- 空状态 -->
          <div
            v-if="!groupNumber && !selectedGroupInfo && !isSearching"
            class="search-guide"
          >
            <div class="guide-icon iconfont icon-CDnmxN01"></div>
            <h4>查找群聊</h4>
            <p>输入群号码搜索并加入群聊</p>
          </div>
        </div>

        <!-- 底部操作 -->
        <div class="modal-footer">
          <div class="alert-tip">
            <ExclamationCircleFilled class="alert-icon" />
            <span>提交加入申请即表示您同意遵守该群的相关规定</span>
          </div>
          <div class="action-row">
            <button
              class="btn btn-cancel"
              @click="handleClose"
              :disabled="isSubmitting"
            >
              取消
            </button>
            <button
              class="btn btn-confirm"
              :disabled="!selectedGroupInfo || isSubmitting"
              @click="handleSubmit"
            >
              <span v-if="isSubmitting" class="loading-spinner"></span>
              <span>{{ isSubmitting ? "提交中…" : "申请加入" }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from "vue";
import { message } from "ant-design-vue";
import {
  searchGroupByNumber,
  joinGroupByNumber,
  type GroupInfo,
} from "../untils/groupManager";
import {
  CloseOutlined,
  LoadingOutlined,
  CheckCircleFilled,
  ExclamationCircleFilled,
} from "@ant-design/icons-vue";

interface Props {
  visible: boolean;
  isSubmitting?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  visible: false,
  isSubmitting: false,
});

const emit = defineEmits<{
  "update:visible": [value: boolean];
  close: [];
  success: [];
}>();

const defaultAvatar =
  "https://cube.elemecdn.com/9/c2/f0ee8a3c7c9638a54940382568c9dpng.png";

const groupNumber = ref("");
const groupNumberError = ref("");
const selectedGroupInfo = ref<GroupInfo | null>(null);
const searchResult = ref<GroupInfo | null>(null);
const isSearching = ref(false);
let searchTimer: ReturnType<typeof setTimeout> | null = null;

const handleClose = () => {
  if (props.isSubmitting) return;
  emit("update:visible", false);
  emit("close");
  resetForm();
};

const resetForm = () => {
  groupNumber.value = "";
  groupNumberError.value = "";
  selectedGroupInfo.value = null;
  searchResult.value = null;
};

const handleOverlayClick = () => {};

watch(
  () => props.visible,
  (val) => {
    if (!val) {
      resetForm();
    }
  },
  { immediate: true },
);

const handleGroupNumberInput = (e: Event) => {
  const val = (e.target as HTMLInputElement).value;
  groupNumber.value = val;
  groupNumberError.value = "";
  selectedGroupInfo.value = null;
  searchResult.value = null;

  if (searchTimer) clearTimeout(searchTimer);
  if (!val.trim()) return;

  if (!/^[a-zA-Z0-9]+$/.test(val)) {
    groupNumberError.value = "群号只能包含字母和数字";
    return;
  }
  if (val.length < 4 || val.length > 20) {
    groupNumberError.value = "群号长度为4-20位";
    return;
  }

  searchTimer = setTimeout(() => {
    autoSearchGroup(val.trim());
  }, 500);
};

const autoSearchGroup = async (num: string) => {
  try {
    isSearching.value = true;
    const data = await searchGroupByNumber(num);

    if (data.isPrivate) {
      groupNumberError.value = "该群为私密群，无法通过搜索加入";
      searchResult.value = null;
    } else {
      selectedGroupInfo.value = data;
      searchResult.value = data;
      groupNumberError.value = "";
    }
  } catch (err: any) {
    const msg = err.response?.data?.data?.message;
    groupNumberError.value =
      msg || (err.response?.status === 404 ? "未找到该群聊" : "搜索失败");
    searchResult.value = null;
  } finally {
    isSearching.value = false;
  }
};

const selectGroupFromList = (item: GroupInfo) => {
  if (item.isPrivate) {
    message.info("私密群需要邀请才能加入");
    return;
  }
  selectedGroupInfo.value = item;
  groupNumber.value = item.groupNumber;
  groupNumberError.value = "";
  if (searchTimer) clearTimeout(searchTimer);
};

const handleSubmit = async () => {
  if (!selectedGroupInfo.value) {
    message.error("请选择要加入的群聊");
    return;
  }

  try {
    // 复用统一加入群聊接口（私密群拦截 / 需审核走申请 / 公开群直接加入）
    await joinGroupByNumber(
      selectedGroupInfo.value.groupNumber,
      selectedGroupInfo.value,
    );
    emit("update:visible", false);
    emit("success");
    resetForm();
  } catch {
    // 错误提示已在 joinGroupByNumber 内统一处理
  }
};

onUnmounted(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>

<style scoped lang="scss">
// 完全沿用你之前统一的配色与间距
.join-group-modal {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-dialog {
  width: 100%;
  max-width: 600px;
  max-height: 85vh;
  background: var(--dt-panel-solid, var(--card-bg));
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid var(--border-color);
  background: var(--dt-panel-solid, var(--card-bg));

  .header-left {
    .title {
      margin: 0 0 4px;
      font-size: 20px;
      font-weight: 600;
      color: var(--text-primary);
    }
    .desc {
      margin: 0;
      font-size: 13px;
      color: var(--text-tertiary);
    }
  }

  .btn-close {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: transparent;
    border: none;
    font-size: 16px;
    color: var(--text-tertiary);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s;

    &:hover {
      background: var(--bg-tertiary);
      color: var(--text-primary);
    }
  }
}

.modal-body {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  background: var(--dt-panel-solid, var(--card-bg));
}

.search-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.search-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 14px;
  color: var(--text-primary);
  background: var(--dt-panel-solid, var(--card-bg));
  transition: border-color 0.2s;

  &::placeholder {
    color: var(--text-tertiary);
  }

  &:focus {
    outline: none;
    border-color: #4080ff;
  }

  &.input-error {
    border-color: var(--error-color);
    background: var(--error-bg);
  }
}

.search-feedback {
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 6px;

  .searching {
    color: var(--text-tertiary);
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .error {
    color: var(--error-color);
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .success {
    color: var(--success-color);
    display: flex;
    align-items: center;
    gap: 6px;
  }
}

.feedback-icon {
  font-size: 14px;
}

.small-spin {
  font-size: 12px;
  color: #4080ff;
}

.group-list-panel {
  .panel-header {
    margin-bottom: 12px;

    h3 {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
      color: var(--text-primary);
    }
  }

  .list-container {
    max-height: 260px;
    overflow-y: auto;
  }

  .group-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px;
    border-radius: 8px;
    cursor: pointer;
    transition: background 0.2s;

    &:hover {
      background: var(--bg-tertiary);
    }

    &.active {
      background: var(--color-primary-light);
    }
  }

  .group-item-left {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
  }

  .avatar-box {
    position: relative;

    .avatar {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      object-fit: cover;
    }

    .private-badge {
      position: absolute;
      bottom: -2px;
      right: -2px;
      width: 16px;
      height: 16px;
      background: var(--warning-color);
      border-radius: 50%;
    }
  }

  .group-info {
    flex: 1;
  }

  .item-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 4px;

    .name {
      font-size: 14px;
      font-weight: 500;
      color: var(--text-primary);
    }

    .tags {
      display: flex;
      gap: 6px;
    }

    .tag {
      font-size: 10px;
      padding: 2px 6px;
      border-radius: 4px;

      &.private {
        background: var(--warning-bg);
        color: var(--warning-color);
      }

      &.approval {
        background: var(--color-primary-light);
        color: #4080ff;
      }
    }
  }

  .item-info {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: var(--text-tertiary);

    .count {
      color: var(--text-tertiary);
    }
  }
}

.group-detail-panel {
  .panel-header {
    margin: 0 0 12px;
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .detail-card {
    background: var(--bg-tertiary);
    border-radius: 12px;
    padding: 16px;
  }

  .detail-head {
    display: flex;
    align-items: center;
    gap: 14px;
    padding-bottom: 14px;
    margin-bottom: 14px;
    border-bottom: 1px solid var(--border-color);

    .detail-avatar {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      object-fit: cover;
    }

    .base-info {
      .group-name {
        margin: 0 0 4px;
        font-size: 16px;
        font-weight: 500;
        color: var(--text-primary);
      }

      .group-number {
        margin: 0 0 8px;
        font-size: 12px;
        color: var(--text-tertiary);
      }

      .detail-tags {
        display: flex;
        gap: 8px;
      }

      .detail-tag {
        font-size: 11px;
        padding: 2px 8px;
        border-radius: 4px;

        &.private {
          background: var(--warning-bg);
          color: var(--warning-color);
        }

        &.public {
          background: var(--color-primary-light);
          color: #4080ff;
        }

        &.approval {
          background: var(--color-primary-light);
          color: #4080ff;
        }
      }
    }
  }

  .detail-info-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 14px;

    .info-item {
      display: flex;
      flex-direction: column;
      gap: 2px;

      .info-label {
        font-size: 11px;
        color: var(--text-tertiary);
      }

      .info-value {
        font-size: 13px;
        color: var(--text-primary);
      }
    }
  }

  .announce-section {
    .announce-title {
      font-size: 13px;
      font-weight: 500;
      margin-bottom: 8px;
      color: var(--text-primary);
    }

    .announce-content {
      background: var(--dt-panel-solid, var(--card-bg));
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 12px;
      color: var(--text-secondary);
      line-height: 1.5;
      border: 1px solid var(--border-color);
    }
  }
}

.search-guide {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 0;
  text-align: center;

  .guide-icon {
    font-size: 48px;
    color: var(--text-tertiary);
  }

  h4 {
    margin: 0 0 8px;
    font-size: 15px;
    color: var(--text-secondary);
    font-weight: 500;
  }

  p {
    margin: 0;
    font-size: 13px;
    color: var(--text-tertiary);
  }
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid var(--border-color);
  background: var(--dt-panel-solid, var(--card-bg));

  .alert-tip {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    background: var(--bg-tertiary);
    border-radius: 6px;
    margin-bottom: 16px;
    font-size: 12px;
    color: var(--text-tertiary);

    .alert-icon {
      font-size: 14px;
      color: var(--text-tertiary);
    }
  }

  .action-row {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }

  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 36px;
    padding: 0 22px;
    border-radius: 6px;
    font-size: 14px;
    font-weight: 500;
    border: none;
    line-height: 1;
    cursor: pointer;
    transition: background 0.2s;

    &.btn-cancel {
      background: var(--bg-tertiary);
      color: var(--text-secondary);

      &:hover {
        background: var(--border-color);
      }
    }

    &.btn-confirm {
      background: var(--card-bg);
      color: var(--text-primary);
      border: 1px solid var(--border-color);

      &:hover {
        background: var(--bg-tertiary);
        border-color: var(--text-secondary);
      }

      &:disabled {
        background: var(--bg-tertiary);
        color: var(--text-tertiary);
        cursor: not-allowed;
      }
    }
  }
}

.loading-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid var(--border-color);
  border-top-color: var(--text-primary);
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
  display: inline-block;
  margin-right: 6px;
  vertical-align: middle;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

/* 可读性优化 */
.title { font-size: 22px; }
.desc { font-size: 15px; }
.search-input { min-height: 44px; font-size: 16px; padding: 13px 15px; }
.search-feedback,
.item-info,
.info-label,
.detail-tag { font-size: 14px; }
.group-list-panel .panel-header h3,
.item-title .name { font-size: 15px; }
.tag { font-size: 11px; }
.group-name { font-size: 18px; }
.group-number,
.info-value,
.announce-title { font-size: 15px; }
.announce-content { font-size: 13px; }
.alert-tip { font-size: 14px; }
.empty-title { font-size: 17px; }
.search-guide { font-size: 15px; }
.btn { min-height: 44px; height: 44px; padding: 0 26px; font-size: 16px; }
</style>