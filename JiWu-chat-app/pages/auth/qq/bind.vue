<!-- QQ绑定回调页面 -->
<template>
  <div class="bind-loading">
    <div class="bind-container">
      <div v-if="!hasError && !bindSuccess" class="loading-spinner">
        <div class="spinner"></div>
      </div>

      <div class="status-text" :class="{ error: hasError, success: bindSuccess }">
        {{ displayText }}
      </div>

      <div v-if="bindSuccess" class="bind-info">
        <span v-if="bindLocation">绑定位置：{{ bindLocation }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useRouter, useRoute } from "vue-router";

const router = useRouter();
const route = useRoute();

const bindSuccess = ref(false);
const hasError = ref(false);
const statusMessage = ref("");
const bindLocation = ref("");

const displayText = computed(() => {
  if (hasError.value) return statusMessage.value || "绑定失败，请重试";
  if (bindSuccess.value) return statusMessage.value || "QQ绑定成功！";
  return "正在处理绑定结果...";
});

/**
 * 绑定页通常是「安全中心」弹出的新窗口：
 * 优先把结果 postMessage 给父窗口并自动关闭，父窗口收到后刷新绑定状态。
 * @returns 是否已通知父窗口（非弹窗场景返回 false，走普通页面跳转）
 */
const notifyOpener = (success: boolean, payload: { location?: string; error?: string }): boolean => {
  if (!window.opener || window.opener === window) return false;

  const data = { type: "qq-bind-result", success, ...payload };
  try {
    window.opener.postMessage(data, window.location.origin);
  } catch {
    try {
      window.opener.postMessage(data, "*");
    } catch {
      /* ignore */
    }
  }

  setTimeout(() => window.close(), 800);
  return true;
};

onMounted(() => {
  const bindSuccessParam = route.query.bind_success as string;
  const locationParam = route.query.location as string;
  const errorParam = route.query.error as string;

  if (errorParam) {
    const errMsg = decodeURIComponent(errorParam);
    hasError.value = true;
    statusMessage.value = errMsg;
    notifyOpener(false, { error: errMsg });
    return;
  }

  if (bindSuccessParam === "true") {
    bindSuccess.value = true;
    bindLocation.value = locationParam ? decodeURIComponent(locationParam) : "";
    statusMessage.value = "QQ账号绑定成功！";
    if (notifyOpener(true, { location: bindLocation.value })) return;
    router.push("/message");
  } else {
    hasError.value = true;
    statusMessage.value = "绑定失败，请返回重试";
    notifyOpener(false, { error: statusMessage.value });
  }
});
</script>

<style scoped>
.bind-loading {
  width: 100vw;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--bg-tertiary);
}

.bind-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.loading-spinner {
  margin-bottom: 4px;
}

.spinner {
  width: 28px;
  height: 28px;
  border: 2px solid var(--border-color);
  border-top: 2px solid #007aff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.status-text {
  font-size: 15px;
  text-align: center;
  color: var(--text-primary);
}

.status-text.error {
  color: #ff3b30;
}

.status-text.success {
  color: #28a745;
}

.bind-info {
  font-size: 13px;
  color: var(--text-tertiary);
}
</style>
