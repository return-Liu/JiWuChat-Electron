<template>
  <div class="admin-users-page">
    <header class="page-header">
      <div>
        <h1>用户管理</h1>
        <p>仅平台管理员可封禁或解封账号</p>
      </div>
      <button class="btn btn-secondary" :disabled="loading || !searched" @click="loadUsers">
        {{ loading ? "加载中..." : "刷新" }}
      </button>
    </header>

    <div v-if="!isAdmin" class="state-box">仅管理员可访问此页面</div>

    <template v-else>
      <div class="search-bar">
        <input
          v-model="keyword"
          class="search-input"
          placeholder="输入用户名、昵称、邮箱或 UID"
          @keyup.enter="loadUsers"
        />
        <button class="btn btn-primary" :disabled="loading" @click="loadUsers">搜索</button>
      </div>

      <div v-if="users.length" class="user-list">
        <article v-for="user in users" :key="user.id" class="user-card">
          <img class="user-avatar" :src="user.avatar || defaultAvatar" :alt="user.nickname || user.username" />
          <div class="user-info">
            <div class="user-name">
              {{ user.nickname || user.username || "未命名用户" }}
              <span v-if="user.isAdmin" class="badge badge-admin">管理员</span>
              <span v-else-if="user.isBanned" class="badge badge-banned">已封禁</span>
              <span v-else class="badge badge-normal">正常</span>
            </div>
            <div class="user-meta">
              @{{ user.username || "-" }} · UID {{ user.uid || "-" }}
            </div>
            <div v-if="user.isBanned" class="ban-reason">
              封禁原因：{{ user.banReason || "违反平台规范" }}
            </div>
          </div>
          <button
            v-if="!user.isAdmin"
            class="btn"
            :class="user.isBanned ? 'btn-success' : 'btn-danger'"
            @click="openAction(user)"
          >
            {{ user.isBanned ? "解封" : "封禁" }}
          </button>
        </article>
      </div>

      <div v-else class="state-box">
        <a-empty
          :description="
            searched
              ? '没有找到匹配的用户'
              : '输入用户名、昵称、邮箱或 UID 搜索用户'
          "
        />
      </div>
    </template>

    <div v-if="modal.open" class="modal-mask" @click.self="closeModal">
      <div class="modal-panel">
        <h3>{{ modal.user?.isBanned ? "确认解封用户" : "确认封禁用户" }}</h3>
        <p class="modal-desc">
          {{ modal.user?.nickname || modal.user?.username }}（UID {{ modal.user?.uid || "-" }}）
        </p>
        <textarea
          v-if="!modal.user?.isBanned"
          v-model="modal.reason"
          class="reason-input"
          maxlength="255"
          placeholder="请输入封禁原因"
        ></textarea>
        <p v-else class="modal-desc">解封后该用户可以重新登录。</p>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="closeModal">取消</button>
          <button class="btn" :class="modal.user?.isBanned ? 'btn-success' : 'btn-danger'" :disabled="submitting" @click="submitAction">
            {{ submitting ? "处理中..." : modal.user?.isBanned ? "确认解封" : "确认封禁" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from "vue";
import { message } from "ant-design-vue";
import request from "../untils/request";

const defaultAvatar = "https://cube.elemecdn.com/9/c2/f0ee8a3c7c9638a54940382568c9dpng.png";

const isAdmin = ref(false);
const loading = ref(false);
const submitting = ref(false);
const searched = ref(false);
const keyword = ref("");
const users = ref<any[]>([]);
const modal = reactive<{ open: boolean; user: any | null; reason: string }>({
  open: false,
  user: null,
  reason: "",
});

const loadUsers = async () => {
  const kw = keyword.value.trim();
  // 默认不展示全量用户：没有关键词时直接回到空状态
  if (!kw) {
    users.value = [];
    searched.value = false;
    return;
  }

  loading.value = true;
  try {
    const res: any = await request.get("/moderation/users", {
      params: { keyword: kw },
    });
    users.value = res?.data?.users || res?.users || [];
    searched.value = true;
  } catch (error: any) {
    message.error(error?.response?.data?.data?.message || "获取用户列表失败");
    users.value = [];
    searched.value = false;
  } finally {
    loading.value = false;
  }
};

const openAction = (user: any) => {
  modal.open = true;
  modal.user = user;
  modal.reason = user.banReason || "";
};

const closeModal = () => {
  modal.open = false;
  modal.user = null;
  modal.reason = "";
};

const submitAction = async () => {
  if (!modal.user) return;
  const user = modal.user;
  submitting.value = true;
  try {
    if (user.isBanned) {
      await request.post(`/moderation/users/${user.id}/unban`);
      message.success("用户已解封");
    } else {
      await request.post(`/moderation/users/${user.id}/ban`, {
        reason: modal.reason.trim() || "违反平台规范",
      });
      message.success("用户已封禁");
    }
    closeModal();
    await loadUsers();
  } catch (error: any) {
    message.error(error?.response?.data?.data?.message || "操作失败");
  } finally {
    submitting.value = false;
  }
};

// 清空搜索词时立即回到空状态，不保留上一次的结果
watch(keyword, (value) => {
  if (!value.trim()) {
    users.value = [];
    searched.value = false;
  }
});

onMounted(async () => {
  try {
    const res: any = await request.get("/moderation/whoami");
    isAdmin.value = Boolean(res?.data?.isAdmin ?? res?.isAdmin);
  } catch {
    isAdmin.value = false;
  }
});
</script>

<style scoped>
.admin-users-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  min-height: 0;
  padding: 22px;
  overflow: hidden;
  background: var(--bg-primary);
  color: var(--text-primary);
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.page-header h1 {
  margin: 0;
  font-size: 22px;
}

.page-header p {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--text-secondary);
}

.search-bar {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}

.search-input {
  flex: 1;
  min-width: 0;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--card-bg);
  color: var(--text-primary);
  font-size: 14px;
  outline: none;
}

.search-input:focus {
  border-color: #1890ff;
}

.user-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 4px;
  overscroll-behavior: contain;
}

/* 滚动条：细窄半透明，夜间模式也能看清 */
.user-list::-webkit-scrollbar {
  width: 8px;
}

.user-list::-webkit-scrollbar-track {
  background: transparent;
}

.user-list::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--border-color);
}

.user-list::-webkit-scrollbar-thumb:hover {
  background: var(--text-tertiary);
}

.user-card {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  padding: 14px;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background: var(--card-bg);
}

.user-avatar {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.user-info {
  flex: 1;
  min-width: 0;
}

.user-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
}

.user-meta,
.ban-reason {
  margin-top: 4px;
  font-size: 12px;
  color: var(--text-secondary);
  word-break: break-all;
}

.ban-reason {
  color: #d4380d;
}

.badge {
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
}

.badge-admin {
  background: rgba(24, 144, 255, 0.12);
  color: #1890ff;
}

.badge-banned {
  background: rgba(255, 77, 79, 0.12);
  color: #d4380d;
}

.badge-normal {
  background: rgba(82, 196, 26, 0.12);
  color: #389e0d;
}

.btn {
  height: 40px;
  padding: 0 16px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  flex-shrink: 0;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: #1890ff;
  color: #fff;
}

.btn-secondary {
  border: 1px solid var(--border-color);
  background: var(--card-bg);
  color: var(--text-primary);
}

.btn-danger {
  background: #ff4d4f;
  color: #fff;
}

.btn-success {
  background: #52c41a;
  color: #fff;
}

.state-box {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 0;
  padding: 32px 20px;
  overflow-y: auto;
}

.state-box :deep(.ant-empty-description) {
  color: var(--text-secondary);
  font-size: 13px;
}

.modal-mask {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.5);
}

.modal-panel {
  width: min(440px, calc(100vw - 40px));
  max-height: calc(100vh - 48px);
  overflow-y: auto;
  padding: 20px;
  border-radius: 14px;
  background: var(--dt-panel-solid, var(--card-bg));
  border: 1px solid var(--border-color);
}

.modal-panel h3 {
  margin: 0;
  font-size: 17px;
}

.modal-desc {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--text-secondary);
}

.reason-input {
  width: 100%;
  min-height: 92px;
  margin-top: 12px;
  padding: 10px 12px;
  resize: vertical;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 14px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
}

@media (max-width: 640px) {
  .admin-users-page {
    padding: 16px;
  }

  .user-card {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .user-card .btn {
    width: 100%;
  }
}
</style>
