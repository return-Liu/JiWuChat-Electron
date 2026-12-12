<template>
  <div class="share-card-wrap" :class="{ 'has-dynamic-bg': siderColorStore.hasDynamicBackground }">
    <!-- 名片卡片：与群邀请卡片（SystemMessageCard）一致的视觉 -->
    <div class="msg-card" @click="openDetail">
      <div class="msg-card-body">
        <div class="msg-info">
          <div class="msg-title">{{ title }}</div>
          <div class="msg-subtitle">{{ subtitle }}</div>
        </div>
        <div class="card-avatar">
          <img :src="avatar" alt="" />
        </div>
      </div>
      <div class="card-divider" />
      <div class="card-footer">
        <span class="status-text">{{ statusText }}</span>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="detailVisible" class="share-detail-overlay" @click.self="detailVisible = false">
        <div class="share-detail-card">
          <div class="detail-header">
            <h3 class="detail-title">{{ isUser ? "好友详情" : "群聊详情" }}</h3>
            <button class="detail-close" type="button" @click="detailVisible = false">✕</button>
          </div>
          <div class="detail-body">
            <div class="detail-profile">
              <img :src="avatar" class="detail-avatar" alt="" />
              <div class="detail-profile-info">
                <h4 class="detail-name">{{ name }}</h4>
                <div class="detail-id">
                  <span class="detail-id-label">{{ isUser ? "用户 UID" : "群号" }}</span>
                  <span class="detail-id-value">{{ idValue }}</span>
                </div>
              </div>
            </div>
            <div class="detail-section">
              <div class="detail-section-title">
                {{ isUser ? "个性签名" : "群公告" }}
              </div>
              <p class="detail-desc">{{ desc }}</p>
            </div>
            <button class="detail-action" type="button" :disabled="actionLoading" @click="handleAction">
              {{ actionLoading ? "处理中..." : isUser ? "添加好友" : "加入群聊" }}
            </button>
            <p class="detail-tip">
              {{ isUser ? "对方通过名片分享，点击上方按钮即可发送好友申请" : "点击上方按钮即可申请加入该群聊" }}
            </p>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import { message } from "ant-design-vue";
import type { ChatMessage } from "../types/chatTypes";
import { useSiderColor } from "../stores/siderColor";
import { joinGroupByNumber } from "../untils/groupManager";
import { searchUsers, sendFriendRequest } from "../untils/friendManager";

interface Props {
  message: ChatMessage;
}

const props = defineProps<Props>();

const siderColorStore = useSiderColor();
const detailVisible = ref(false);

/** 解析名片消息内容 */
const data = computed(() => {
  try {
    return typeof props.message.content === "string"
      ? JSON.parse(props.message.content)
      : props.message.content || {};
  } catch {
    return {};
  }
});

const isUser = computed(() => props.message.messageType === "share_user_card");

const avatar = computed(() =>
  isUser.value ? data.value.targetUser?.avatar || "" : data.value.targetGroup?.avatar || "",
);

const name = computed(() =>
  isUser.value
    ? data.value.targetUser?.nickname || data.value.targetUser?.username || "未知用户"
    : data.value.targetGroup?.name || "未知群聊",
);

const idValue = computed(() =>
  isUser.value ? data.value.targetUser?.uid || "" : data.value.targetGroup?.groupNumber || "",
);

const title = computed(() => (isUser.value ? "好友名片" : "群名片"));

const subtitle = computed(() =>
  isUser.value
    ? `用户：${data.value.targetUser?.nickname || data.value.targetUser?.username || "未知"}`
    : `群聊"${data.value.targetGroup?.name || "未知"}"，群号：${
        data.value.targetGroup?.groupNumber || "无"
      }`,
);

const statusText = computed(() => (isUser.value ? "查看好友" : "查看群聊"));

const desc = computed(() =>
  isUser.value
    ? data.value.targetUser?.bio || "这个人很懒，什么都没留下"
    : data.value.targetGroup?.rule || "暂无群公告",
);

const openDetail = () => {
  detailVisible.value = true;
};

const actionLoading = ref(false);

const handleAction = async () => {
  if (actionLoading.value) return;
  actionLoading.value = true;
  try {
    if (isUser.value) {
      await handleAddFriend();
    } else {
      await handleJoinGroup();
    }
  } finally {
    actionLoading.value = false;
  }
};

/** 通过 UID 搜索用户后发送好友申请 */
const handleAddFriend = async () => {
  const uid = idValue.value;
  if (!uid) {
    message.error("该用户未提供 UID");
    return;
  }
  const users = await searchUsers(uid);
  const target = users.find((u) => String((u as any).uid) === uid) || users[0];
  if (!target) {
    message.error("未找到该用户");
    return;
  }
  await sendFriendRequest(target.id);
};

/** 通过群号加入群聊（复用「加入群聊」弹窗的统一接口：私密群拦截 / 需审核走申请 / 公开群直接加入） */
const handleJoinGroup = async () => {
  const groupNumber = idValue.value;
  if (!groupNumber) {
    message.error("该群聊未提供群号");
    return;
  }
  try {
    await joinGroupByNumber(groupNumber);
    detailVisible.value = false;
  } catch {
    // 错误提示已在 joinGroupByNumber 内统一处理
  }
};
</script>

<style scoped>
.share-card-wrap {
  margin: 2px 0;
}

/* 名片卡片：复用群邀请卡片（SystemMessageCard）视觉 */
.msg-card {
  width: 230px;
  background: var(--dt-panel-solid, var(--card-bg));
  border-radius: 12px;
  border: 1px solid var(--border-color);
  overflow: hidden;
  cursor: pointer;
  transition: all 0.25s ease;
}

.msg-card-body {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  padding: 10px 12px;
  min-height: 56px;
}

.card-avatar {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  overflow: hidden;
  flex-shrink: 0;
  background: var(--bg-tertiary);
}

.card-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.msg-info {
  flex: 1;
  min-width: 0;
  padding-right: 8px;
}

.msg-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.3;
}

.msg-subtitle {
  font-size: 11px;
  color: #8e8e93;
  margin-top: 2px;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-divider {
  height: 1px;
  background: var(--bg-tertiary);
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 12px;
}

.status-text {
  color: #8e8e93;
  font-size: 10px;
}

/* 个性装扮（动态背景）时，名片卡片毛玻璃半透明深底（与群邀请卡片一致） */
.share-card-wrap.has-dynamic-bg .msg-card {
  background: rgba(0, 0, 0, 0.34);
  border-color: rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}
.share-card-wrap.has-dynamic-bg .msg-title {
  color: var(--dt-text);
  text-shadow: var(--dt-text-shadow);
}
.share-card-wrap.has-dynamic-bg .msg-subtitle,
.share-card-wrap.has-dynamic-bg .status-text {
  color: rgba(255, 255, 255, 0.85);
  text-shadow: var(--dt-text-shadow);
}
.share-card-wrap.has-dynamic-bg .card-divider {
  background: rgba(255, 255, 255, 0.25);
}
.share-card-wrap.has-dynamic-bg .card-avatar {
  background: rgba(255, 255, 255, 0.15);
}

/* 详情弹窗 */
.share-detail-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
}

.share-detail-card {
  width: fit-content;
  min-width: 260px;
  max-width: 92vw;
  background: var(--dt-panel-solid, var(--card-bg));
  border-radius: 14px;
  overflow: hidden;
}

.detail-header {
  padding: 10px 16px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.detail-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.detail-close {
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: 50%;
  cursor: pointer;
  font-size: 14px;
  color: var(--text-tertiary);
}

.detail-close:hover {
  background: var(--bg-tertiary);
}

.detail-body {
  padding: 12px 16px 12px;
}

.detail-profile {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.detail-avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  background: var(--bg-tertiary);
}

.detail-profile-info {
  flex: 1;
  min-width: 0;
}

.detail-name {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.detail-section {
  margin-bottom: 10px;
}

.detail-section-title {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-tertiary);
  margin-bottom: 4px;
}

.detail-desc {
  margin: 0;
  padding: 6px 10px;
  font-size: 13px;
  color: var(--text-primary);
  line-height: 1.5;
  text-align: left;
  word-break: break-word;
  white-space: pre-wrap;
  background: var(--bg-tertiary);
  border-radius: 8px;
}

.detail-id {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.detail-id-label {
  font-size: 12px;
  color: var(--text-primary);
}

.detail-id-value {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  user-select: text;
}

.detail-action {
  width: 100%;
  padding: 8px 0;
  border: none;
  border-radius: 8px;
  background: #409eff;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}

.detail-action:hover:not(:disabled) {
  background: #66b1ff;
}

.detail-action:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.detail-tip {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--text-primary);
  opacity: 0.8;
  text-align: center;
}
</style>
