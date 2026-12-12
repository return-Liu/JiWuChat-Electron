<template>
  <div
    class="layout-container"
    :class="{ 'auth-layout': isElectronEnv && isAuthPage && route.path !== '/register' }"
  >
    <CustomTitleBar
      v-if="isElectronEnv"
      :isAuthPage="isAuthPage"
      :authBackground="route.path === '/register' ? '#ffffff' : undefined"
    />
    <main class="layout-content"><slot /></main>
    <!-- 全局通话界面 -->
    <CallInterface />
    <!-- 全局来电通知 -->
    <GlobalCallNotification ref="globalCallNotificationRef" />
    <div
      v-if="isElectronEnv && isAuthPage && route.path !== '/register'"
      class="auth-flow-purple"
    ></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from "vue";
import { useRoute } from "vue-router";
import { isElectron } from "../untils/electronHelper";
import { useTheme } from "../composables/useTheme";
import CustomTitleBar from "../components/CustomTitleBar.vue";
import CallInterface from "../components/CallInterface.vue";
import GlobalCallNotification from "../components/GlobalCallNotification.vue";

const isElectronEnv = ref(false);
const route = useRoute();
const globalCallNotificationRef = ref<InstanceType<typeof GlobalCallNotification>>();

// 明暗模式：初始化并注册跨窗口同步监听（主窗口收到设置窗口广播后立即应用）
const { initTheme: initThemeMode } = useTheme();

// 判断是否为认证页面（登录、注册、忘记密码）
const isAuthPage = computed(() => {
  const authPaths = ["/login", "/register", "/forgot-password"];
  return authPaths.includes(route.path);
});

onMounted(() => {
  isElectronEnv.value = isElectron();

  // 认证页面（登录/注册/忘记密码）不需要主题：强制移除 dark class，保持浅色
  if (isAuthPage.value) {
    document.documentElement.classList.remove("dark");
    document.documentElement.style.removeProperty("color-scheme");
  } else {
    // 非认证页面：初始化明暗模式（含跨窗口同步监听），主窗口收到设置窗口广播后立即应用
    initThemeMode();
  }

  // 挂载全局来电通知组件引用
  if (globalCallNotificationRef.value) {
    (window as any).globalCallNotificationRef = globalCallNotificationRef.value;
  }
});

onUnmounted(() => {
  // 清理window引用
  (window as any).globalCallNotificationRef = null;
});
</script>

<style scoped>
.layout-container {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.auth-layout {
  position: relative;
  isolation: isolate;
  background: #fbfdff;
}

.auth-layout::before,
.auth-layout::after {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  width: 160%;
  height: 160%;
  left: -30%;
  top: -30%;
  z-index: -1;
  pointer-events: none;
}

.auth-layout::before {
  background: radial-gradient(circle, rgba(206, 226, 255, 0.6) 0%, rgba(206, 226, 255, 0) 60%);
  animation: authFlowBlue 11s linear infinite -4s;
}

.auth-layout::after {
  background: radial-gradient(circle, rgba(255, 213, 230, 0.6) 0%, rgba(255, 213, 230, 0) 60%);
  animation: authFlowPink 7s linear infinite -2.3s;
}

@keyframes authFlowBlue {
  0% {
    transform: translate3d(-28%, -18%, 0) scale(1);
  }
  18% {
    transform: translate3d(12%, -32%, 0) scale(1.12);
  }
  37% {
    transform: translate3d(32%, 8%, 0) scale(1.02);
  }
  55% {
    transform: translate3d(-8%, 30%, 0) scale(1.08);
  }
  72% {
    transform: translate3d(-32%, -6%, 0) scale(1);
  }
  88% {
    transform: translate3d(18%, 22%, 0) scale(1.1);
  }
  100% {
    transform: translate3d(-28%, -18%, 0) scale(1);
  }
}

@keyframes authFlowPink {
  0% {
    transform: translate3d(25%, 25%, 0) scale(1);
  }
  16% {
    transform: translate3d(-12%, 32%, 0) scale(1.1);
  }
  34% {
    transform: translate3d(-30%, -10%, 0) scale(1.02);
  }
  52% {
    transform: translate3d(8%, -30%, 0) scale(1.12);
  }
  70% {
    transform: translate3d(30%, 18%, 0) scale(1);
  }
  86% {
    transform: translate3d(-20%, -24%, 0) scale(1.08);
  }
  100% {
    transform: translate3d(25%, 25%, 0) scale(1);
  }
}

.auth-flow-purple {
  position: absolute;
  left: -30%;
  top: -30%;
  width: 160%;
  height: 160%;
  z-index: -1;
  pointer-events: none;
  background: radial-gradient(circle, rgba(222, 210, 255, 0.6) 0%, rgba(222, 210, 255, 0) 60%);
  animation: authFlowPurple 9s linear infinite -6.1s;
}

@keyframes authFlowPurple {
  0% {
    transform: translate3d(-20%, 28%, 0) scale(1);
  }
  15% {
    transform: translate3d(28%, 12%, 0) scale(1.1);
  }
  33% {
    transform: translate3d(10%, -28%, 0) scale(1.02);
  }
  50% {
    transform: translate3d(-30%, -8%, 0) scale(1.12);
  }
  68% {
    transform: translate3d(22%, 28%, 0) scale(1);
  }
  84% {
    transform: translate3d(-6%, -30%, 0) scale(1.08);
  }
  100% {
    transform: translate3d(-20%, 28%, 0) scale(1);
  }
}

.layout-content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>

<style>
/* 页面根节点统一按布局剩余高度渲染，避免 100vh 与标题栏叠加导致底部被裁 */
.layout-content > * {
  height: 100% !important;
  min-height: 0 !important;
}
</style>
