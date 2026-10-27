<template>
  <div
    class="admin-moderation"
    :class="{ 'has-dynamic-bg': hasDynamicBackground }"
    :style="dynamicThemeStyle"
  >
    <DynamicBackground />

    <!-- 全局侧边栏导航（与设置中心保持一致） -->
    <Sidebar :current-area="'settings'" />

    <div class="admin-main">
      <header class="admin-header">
        <div>
          <h1>群聊内容安全</h1>
          <p class="subtitle">查询群聊风险与审核结论，执行封禁 / 解封</p>
        </div>
      </header>

      <!-- 权限提示 -->
      <div v-if="!isAdmin" class="state-box">
        <p>仅管理员可访问此页面</p>
      </div>

      <template v-else>
        <!-- 搜索 -->
        <div class="search-bar">
          <input
            v-model="keyword"
            class="search-input"
            placeholder="输入群 ID 或群号，例如 1 / group_1 / 1000001"
            @keyup.enter="fetchDetail"
          />
          <button class="primary-btn" :disabled="loading" @click="fetchDetail">
            {{ loading ? "查询中…" : "查询" }}
          </button>
        </div>

        <div v-if="loading && !detail" class="state-box">
          <span class="spinner"></span>
          <span>加载中…</span>
        </div>

        <div v-else-if="!detail" class="state-box">
          <p>输入群 ID 或群号后查询</p>
        </div>

        <template v-else>
          <!-- 群概况 -->
          <section class="card">
            <div class="group-head">
              <img class="group-avatar" :src="detail.avatar || fallbackAvatar" alt="" />
              <div class="group-meta">
                <div class="group-name">
                  {{ detail.name }}
                  <span class="badge" :class="detail.status === 'banned' ? 'badge-danger' : 'badge-ok'">
                    {{ detail.status === "banned" ? "已封禁" : "正常" }}
                  </span>
                </div>
                <div class="group-sub">群 ID {{ detail.groupId }} · 群号 {{ detail.groupNumber }}</div>
              </div>
              <div class="group-actions">
                <button class="ghost-btn" :disabled="acting" @click="runAudit">重新审核</button>
                <button
                  v-if="detail.status !== 'banned'"
                  class="danger-btn"
                  :disabled="acting"
                  @click="banModalVisible = true"
                >
                  封禁群聊
                </button>
                <button v-else class="primary-btn" :disabled="acting" @click="runUnban">解除封禁</button>
              </div>
            </div>

            <div class="info-grid">
              <div class="info-item">
                <span class="k">综合风险</span>
                <span class="v" :class="`risk-${detail.riskLevel || 'normal'}`">
                  {{ riskLabel(detail.riskLevel) }}
                </span>
              </div>
              <div class="info-item">
                <span class="k">举报人数（30 天）</span>
                <span class="v">{{ detail.reportRisk?.reportCount || 0 }}</span>
              </div>
              <div class="info-item">
                <span class="k">举报原因</span>
                <span class="v">{{ (detail.reportRisk?.reasons || []).join("、") || "无" }}</span>
              </div>
              <div class="info-item">
                <span class="k">处置建议</span>
                <span class="v">{{ detail.suggestion }}</span>
              </div>
              <div class="info-item">
                <span class="k">审核分数</span>
                <span class="v">{{ detail.aiRisk?.score ?? 0 }}</span>
              </div>
              <div class="info-item">
                <span class="k">审核等级</span>
                <span class="v" :class="`risk-${detail.aiRisk?.level || 'normal'}`">
                  {{ riskLabel(detail.aiRisk?.level) }}
                </span>
              </div>
              <div class="info-item">
                <span class="k">命中类别</span>
                <span class="v">{{ (detail.aiRisk?.reasons || []).join("、") || "无" }}</span>
              </div>
              <div class="info-item">
                <span class="k">最近审核</span>
                <span class="v">{{ formatTime(detail.aiRisk?.checkedAt) || "尚未审核" }}</span>
              </div>
              <div class="info-item wide">
                <span class="k">审核结论</span>
                <span class="v">{{ detail.aiRisk?.summary || "尚未审核" }}</span>
              </div>
              <div v-if="detail.status === 'banned'" class="info-item wide">
                <span class="k">封禁信息</span>
                <span class="v">
                  {{ detail.banReason || "未填写原因" }} · {{ formatTime(detail.bannedAt) }}
                </span>
              </div>
            </div>
          </section>

          <!-- 审核记录 -->
          <section class="card">
            <h2 class="card-title">审核记录（最近 5 次）</h2>
            <table v-if="detail.audits?.length" class="log-table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>分数</th>
                  <th>等级</th>
                  <th>类别</th>
                  <th>触发</th>
                  <th>模型</th>
                  <th>结论</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in detail.audits" :key="item.id">
                  <td>{{ formatTime(item.createdAt) }}</td>
                  <td class="mono">{{ item.score }}</td>
                  <td :class="`risk-${item.level || 'normal'}`">{{ riskLabel(item.level) }}</td>
                  <td>{{ (item.categories || []).join("、") || "无" }}</td>
                  <td>{{ item.trigger === "auto" ? "举报自动" : "手动" }}</td>
                  <td class="mono">{{ item.model || "-" }}</td>
                  <td class="summary-cell">{{ item.summary }}</td>
                </tr>
              </tbody>
            </table>
            <p v-else class="empty-tip">暂无审核记录</p>
          </section>
        </template>
      </template>
    </div>

    <!-- 封禁弹窗 -->
    <Teleport to="body">
      <div v-if="banModalVisible" class="modal-overlay" @click.self="banModalVisible = false">
        <div class="modal-box">
          <h3>封禁群聊</h3>
          <p class="modal-tip">
            封禁后群内成员无法发送消息，前端会显示封禁横幅。解封后立即恢复。
          </p>
          <textarea
            v-model="banReason"
            class="modal-textarea"
            rows="3"
            placeholder="封禁原因（会展示给群成员），例如：群内存在大量诈骗引流信息"
          ></textarea>
          <div class="modal-actions">
            <button class="ghost-btn" @click="banModalVisible = false">取消</button>
            <button class="danger-btn" :disabled="acting" @click="runBan">确认封禁</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { message } from "ant-design-vue";
import request from "../untils/request";
import { useDynamicBackground } from "../composables/useDynamicBackground";
import { useDynamicThemeVars } from "../composables/useDynamicThemeVars";

const { hasDynamicBackground } = useDynamicBackground();
const { dynamicThemeStyle } = useDynamicThemeVars("dark");

const fallbackAvatar =
  "https://cube.elemecdn.com/9/c2/f0ee8a3c7c9638a54940382568c9dpng.png";

const isAdmin = ref(false);
const keyword = ref("");
const loading = ref(false);
const acting = ref(false);
const detail = ref<any>(null);
const banModalVisible = ref(false);
const banReason = ref("");

const RISK_LABELS: Record<string, string> = {
  normal: "正常",
  watch: "关注",
  warning: "存在风险",
  high: "较高风险",
  severe: "严重风险",
};

const riskLabel = (level?: string) => RISK_LABELS[level || "normal"] || "正常";

const formatTime = (value?: string | Date | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
};

/** 从 axios 错误里取后端提示 */
const pickError = (error: any, fallback: string) =>
  error?.response?.data?.data?.message || error?.response?.data?.message || fallback;

const fetchDetail = async () => {
  const value = keyword.value.trim();
  if (!value) {
    message.warning("请输入群 ID 或群号");
    return;
  }
  loading.value = true;
  try {
    const res: any = await request.get(`/moderation/groups/${encodeURIComponent(value)}`, {
      disableAutoMessage: true,
    } as any);
    detail.value = res?.data || null;
    if (!detail.value) message.warning("未查询到群聊");
  } catch (error: any) {
    detail.value = null;
    message.error(pickError(error, "查询失败"));
  } finally {
    loading.value = false;
  }
};

const runAudit = async () => {
  if (!detail.value) return;
  acting.value = true;
  try {
    await request.post(`/moderation/groups/${detail.value.groupId}/ai-audit`, {}, {
      disableAutoMessage: true,
    } as any);
    message.success("审核完成");
    await fetchDetail();
  } catch (error: any) {
    message.error(pickError(error, "审核失败"));
  } finally {
    acting.value = false;
  }
};

const runBan = async () => {
  if (!detail.value) return;
  acting.value = true;
  try {
    await request.post(
      `/moderation/groups/${detail.value.groupId}/ban`,
      { reason: banReason.value.trim() || undefined },
      { disableAutoMessage: true } as any,
    );
    message.success("群聊已封禁");
    banModalVisible.value = false;
    banReason.value = "";
    await fetchDetail();
  } catch (error: any) {
    message.error(pickError(error, "封禁失败"));
  } finally {
    acting.value = false;
  }
};

const runUnban = async () => {
  if (!detail.value) return;
  acting.value = true;
  try {
    await request.post(`/moderation/groups/${detail.value.groupId}/unban`, {}, {
      disableAutoMessage: true,
    } as any);
    message.success("群聊已解封");
    await fetchDetail();
  } catch (error: any) {
    message.error(pickError(error, "解封失败"));
  } finally {
    acting.value = false;
  }
};

onMounted(async () => {
  try {
    const res: any = await request.get("/moderation/whoami", {
      disableAutoMessage: true,
    } as any);
    isAdmin.value = Boolean(res?.data?.isAdmin);
  } catch {
    isAdmin.value = false;
  }
});
</script>

<style scoped lang="scss">
.admin-moderation {
  position: relative;
  width: 100vw;
  height: 100vh;
  background: var(--bg-primary);
  display: flex;
  overflow: hidden;

  &.has-dynamic-bg > :not(.dynamic-bg-layer) {
    position: relative;
    z-index: 1;
  }

  &.has-dynamic-bg .qq-sidebar {
    z-index: 2;
  }

  .admin-main {
    flex: 1;
    overflow-y: auto;
    min-width: 0;
    padding: 32px;
    box-sizing: border-box;
  }
}

.admin-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.admin-header h1 {
  margin: 0 0 4px;
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary);
}

.subtitle {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary);
}

.search-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.search-input {
  flex: 1;
  max-width: 480px;
  padding: 10px 14px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--card-bg);
  color: var(--text-primary);
  font-size: 14px;
  outline: none;
}

.search-input:focus {
  border-color: #5d33f6;
}

.primary-btn,
.ghost-btn,
.danger-btn {
  padding: 9px 18px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: opacity 0.2s;
}

.primary-btn {
  background: linear-gradient(135deg, #5d33f6, #8b5cf6);
  color: #fff;
}

.ghost-btn {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
}

.danger-btn {
  background: #ef4444;
  color: #fff;
}

.primary-btn:disabled,
.ghost-btn:disabled,
.danger-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.primary-btn:hover:not(:disabled),
.danger-btn:hover:not(:disabled) {
  opacity: 0.88;
}

.card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 20px 24px;
  margin-bottom: 20px;
}

.card-title {
  margin: 0 0 14px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.group-head {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-color);
}

.group-avatar {
  width: 48px;
  height: 48px;
  border-radius: 10px;
  object-fit: cover;
  flex-shrink: 0;
}

.group-meta {
  flex: 1;
  min-width: 0;
}

.group-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.group-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--text-secondary);
}

.group-actions {
  display: flex;
  gap: 10px;
  flex-shrink: 0;
}

.badge {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.badge-ok {
  background: rgba(34, 197, 94, 0.14);
  color: #16a34a;
}

.badge-danger {
  background: rgba(239, 68, 68, 0.14);
  color: #dc2626;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 14px 24px;
  padding-top: 18px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
}

.info-item.wide {
  grid-column: 1 / -1;
}

.info-item .k {
  color: var(--text-secondary);
}

.info-item .v {
  color: var(--text-primary);
  font-weight: 500;
  word-break: break-all;
}

.risk-normal {
  color: var(--text-primary);
}

.risk-watch {
  color: #f59e0b;
}

.risk-warning {
  color: #f97316;
}

.risk-high {
  color: #ef4444;
}

.risk-severe {
  color: #b91c1c;
  font-weight: 700;
}

.state-box {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 60px;
  color: var(--text-secondary);
  font-size: 14px;
}

.spinner {
  width: 22px;
  height: 22px;
  border: 3px solid var(--border-color);
  border-top-color: #5d33f6;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.log-table {
  width: 100%;
  border-collapse: collapse;
}

.log-table th,
.log-table td {
  padding: 12px 14px;
  text-align: left;
  font-size: 13px;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border-color);
}

.log-table th {
  background: var(--bg-secondary);
  font-weight: 600;
}

.log-table tbody tr:last-child td {
  border-bottom: none;
}

.mono {
  font-family: "SF Mono", Monaco, "Cascadia Code", Consolas, monospace;
}

.summary-cell {
  max-width: 320px;
  color: var(--text-secondary) !important;
}

.empty-tip {
  margin: 0;
  padding: 20px 0;
  text-align: center;
  font-size: 13px;
  color: var(--text-secondary);
}

.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
}

.modal-box {
  width: 420px;
  max-width: 90vw;
  padding: 24px;
  border-radius: 14px;
  background: var(--card-bg);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
}

.modal-box h3 {
  margin: 0 0 8px;
  font-size: 17px;
  color: var(--text-primary);
}

.modal-tip {
  margin: 0 0 14px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.modal-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  font-size: 14px;
  resize: vertical;
  outline: none;
  box-sizing: border-box;
}

.modal-textarea:focus {
  border-color: #5d33f6;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 18px;
}
</style>
