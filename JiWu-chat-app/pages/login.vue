<template>
  <div
    :class="['login-container', { 'electron-mode': isElectronEnv, 'quick-mode': isQuickLogin }]"
    @keyup.enter="handleEnterSubmit"
  >
    <div class="login-card">
      <div class="login-wrapper" :class="{ 'account-mode': isQuickLogin }">
        <div v-if="userAvatar" class="login-header account-header">
          <div class="user-avatar-container">
            <img :src="userAvatar" alt="用户头像" class="user-avatar" />
          </div>
          <h2 v-if="userNickname && isQuickLogin" class="account-nickname">{{ userNickname }}</h2>
          <div v-if="isQuickLogin" class="quick-login-actions">
            <label class="custom-checkbox auto-login-row">
              <input v-model="autoLogin" type="checkbox" class="native-checkbox" />
              <span class="checkbox-box"><CheckOutlined v-if="autoLogin" /></span>
              <span>自动登录</span>
            </label>
            <a-button
              type="primary"
              @click="handleQuickLogin"
              class="login-submit-btn quick-login-btn"
              :loading="loading"
              size="default"
              block
            >
              登录
            </a-button>
          </div>
        </div>

        <div v-else class="login-header">
          <img
            v-if="isElectronEnv"
            src="../public/jiwuchat-elctron.png"
            alt="极物聊天"
            class="login-brand-logo"
          />
          <h2>极物聊天</h2>
          <p>聊你所想，聊天随心</p>
        </div>

        <div class="login-form">
          <div v-if="!isQuickLogin" class="form-item">
            <a-input
              v-model:value="loginForm.username"
              placeholder="请输入用户名或邮箱"
              size="large"
              class="input-item"
            />
          </div>

          <div v-if="!isQuickLogin" class="form-item">
            <a-input-password
              v-model:value="loginForm.password"
              placeholder="请输入密码"
              size="large"
              class="input-item"
            />
          </div>

          <div v-if="!isQuickLogin" class="form-options">
            <label class="custom-checkbox">
              <input v-model="autoLogin" type="checkbox" class="native-checkbox" />
              <span class="checkbox-box"><CheckOutlined v-if="autoLogin" /></span>
              <span>自动登录</span>
            </label>
            <label class="custom-checkbox">
              <input v-model="rememberPassword" type="checkbox" class="native-checkbox" />
              <span class="checkbox-box"><CheckOutlined v-if="rememberPassword" /></span>
              <span>记住密码</span>
            </label>
          </div>

          <div v-if="!isQuickLogin" class="form-item login-btn-item">
            <a-button
              type="primary"
              @click="handleLogin"
              class="login-submit-btn"
              :loading="loading"
              :disabled="!agreementChecked"
              size="large"
              block
            >
              登录
            </a-button>
          </div>

          <label v-if="!isQuickLogin" class="custom-checkbox agreement-row">
            <input v-model="agreementChecked" type="checkbox" class="native-checkbox" />
            <span class="checkbox-box"><CheckOutlined v-if="agreementChecked" /></span>
            <span>
              已阅读并同意<a class="agreement-link" @click="openAgreement('service')">服务协议</a>和<a
                class="agreement-link"
                @click="openAgreement('privacy')"
              >极物聊天隐私保护指引</a>
            </span>
          </label>
        </div>

        <div class="social-login-container" :class="{ 'social-first': userAvatar }">
          <div class="social-login-title">第三方登录</div>
          <div class="social-login-buttons">
            <div class="social-login-item">
              <a-button type="text" @click="handleWechatLogin" class="social-login-btn">
                <span class="social-icon-wrapper">
                  <img
                    src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADgAAAA4CAMAAACfWMssAAAAgVBMVEUAAABXu0BYt0BQt0BXu0BWu0BXu0BXu0BXu0BWukBWukBXvEBXu0BXvEBXvEBYukBVukBXu0BWt0BXukBXuEBXu0D////1+/Pq9+fV7s/A5rer3aBsw1jg89uBzHBiwEy14auL0Xug2ZOW1YeBzG93yGSW1YjL6sO14azL6cN2yGP3XpzOAAAAFXRSTlMA3yAQ78+/r5+AUI9w74BgYEBAkHDBb56KAAACF0lEQVRIx52W6XKDIBRGwT3GZmsRUXFP0vb9H7AKGS8aiCXnR0TCmU/gOoh0uJck8jEZwUGYXND/cOPggyz4CE//0HZgKeDIsdSA3Qs1Bk2XejLF7ckGe1fnOT7ZBDsaDxNiZ4Jna4Jnb7rgbeKrK7QnFuzBOxIrYrsJAth9iIdl/9CwLE0pv/elqfoegWpfXdAUYINW9GRkRIBWakBemiOVGRbpE1lpijwaPDANCxvCc8qBbcVF47vq5EQ1YjCK3nyXiXE3QqrpSseeu+jptc96XgWmHSGDEGtCmDHygpK5nUuRdr2MvvfNdMvzXCN+KVNk6RO0qOpr37fXJzFCwdzmT9532THZovmqFHxlF3/WcdWQGUsBI2g3K/G3WG3o4oEVsVqOK4RHaTpfaKkXCVsWzPTL65pPN7X4kxnEX6qIXS4mJqfOH5tVKSJWzJsiXqlcklxe5AI0yuL4RDUpiKkGphRrRFRK+lLk88AQSg4KXVC9TvwSRQ4MU5m1xZ2xlmnEm1LkrqeKTVbU5rcaNtJDCAWqCOutq90CpjiKMTFQZuuah/9Oo+h6ZtPkYTSxI0YKReWLtxFBpJ5bzjOasWYsoBp6HQSRW5R5tz4C4HS0PltjO/H05sH6iQDXtz0d3/94ANPes/9Asjd9572PwE8X6Tm+DPViZMQ5mLUDxGnVCFtqwDH0VlYQS22bcxIGIhn7UXLWWn+10s6FZo+4YQAAAABJRU5ErkJggg=="
                    class="social-icon-img"
                  />
                </span>
              </a-button>
            </div>

            <div class="social-login-item">
              <a-button type="text" @click="handleWeiboLogin" class="social-login-btn">
                <span class="social-icon-wrapper">
                  <img
                    src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADgAAAA4CAMAAACfWMssAAAAh1BMVEUAAADXQDjTQDzaQzfcRTfbRDfcRDbcQzbbRDbbRDfcQzbaQzbbRDbbRDbaRDfcQzbbRDfaQjjaQjXcQzfYRDfbRDTbRDf////gW1D99PPtoZvyubT76Ob20M3pioLdT0Tvrajkc2n20c3rlo7mfnb0xcD43NrrlY7kcmniZ1343driZ1z0xMEgvW1iAAAAFnRSTlMAIBDf34Dv78+/n1BAj7CvcGBgkHBwDUc+aAAAAmpJREFUSMeVlueCqjAQRgOI0qy7m0YVsN297/98OwEdCUQ05w8WDt/MkIjEhJv8RIFHAS/c/CTkM9w4XFKN5ebwgeaDNWURObYa4s+oMWrG1MOruDV9w9o1eU5A37JwDN6CUksTPWsTPXvTRe89wXBCa2rB+ukd6By3K6ca8WcNVoyxLB26i0ex/mxgzRTiMlx990A6C09PZ6XKwXbpIyP6Fn4C8zKONHVYFrJ4tJWfoUMJ5k2PPBi0igHZrX8j4HVLITPXB7udeK1gHem9ziJjouTwQYmnhCCuxh5UhSJO9qKmWwxrTcZeyh5UpcyFyOH0Bi5SaYNNyG7qYeK95CttWUWlJn6PW5RsSgVtlyqxoEhEQs1rNEPrldf5cI8Qb+hxYRKlaVsSY4NZKqU81aynpQY0kTNF3pS4fsDFvTESx4Gi0b4vMqWKdl4UcHWukmSeZXnRV9Gb5VgcDucIJ3B11JbckSmKyXAC7V7I52hxI2WmyYYk0m7+Dbd8JR7boTYlbshOE9WBsYb+MglBZ6r4p8TxXL+Hi7zov2dCnY1N8v7ViIS4z21V9q3U7Ap9YkzOulnrLAkZLtYTA4f+CpYLHEjFgCMdtwhiTBGedT+D/NwtIHU2V3li4tE9iO5qaILQwvF4LNUtTLsr8InnTX6Pebfq8qopmup/V29W0CkRIaNISDmxJwLqNeEYHwG8repzltVpA/Ua8UmP61ErPHy2xnbiniBflg9WxA0sCnXJAMezadDSRM/aRM/eDMCb4n7Z/glE9rOhq5i8xPFfaz7GmdXIs9aw4O1qZIUxam9IdtuwS/aCaJcYrT+uh9kYccQkXQAAAABJRU5ErkJggg=="
                    class="social-icon-img"
                  />
                </span>
              </a-button>
            </div>

            <div class="social-login-item">
              <a-button type="text" @click="handleQQLogin" class="social-login-btn">
                <span class="social-icon-wrapper">
                  <img
                    class="social-icon-img"
                    src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADgAAAA4CAMAAACfWMssAAAAb1BMVEUAAABMouVIn+NEn99MouVMouVMo+ZMouVKouRKouJMn+NMouZLouRLo+VMoeNMouZLoeVLoeVNn+RMouX///+83Pal0PL0+v6x1vRireiay/FXqOfS6Pl5uevH4vePxe+Ev+1utOrp9Pzp8/yEv+7XzqLPAAAAE3RSTlMA3yAQ74C/n2BQQK9wz5CPz7BwJ8NfpgAAAbNJREFUSMe1lutygjAQhTeEOyi2AQIC3t//GcvYqk3OYsh0+v1yMN+czc4mQBwyL5ONUDMiLsqc1iGzOFQGYZGu0KLZQkQSrNSQ6I2aGRqkpktxlXJQSc4LNsqJCBhPOCQwwXOa6PmbErxlNpJeVMqD6uWliqOfprPiyN5tcOp0PaObntnmo9hIAV39pFNA9BOogKb+RQN/h9+RCfzR1gbtQqSArtQmemAjUy4QI7GxBTy92qKGJfEshlgp0DO15srmhuIRFuX0Cc/2KO5hUUkF1xt3dxKKuUS3uCPBjA0w4rySwqYyDLCM+EqxVrd45UTtFm81ywlEuzkHXhyhOfY1DArfntg+jRMY/PB80CeODaLhHigpt7fYNSgeuvpgD7k0j9V4Gfbc6RjN7oRE1rCeejVo27vMD4/WFokynB33qUpnUYb+t5zg7+OhNYrVxx5PIzGRJ9ijniwxIC7y3DV3urZ9/DrDfQxvR793a+YnpvRk6+Nt6YXceRQq//rxgKb/h87/fVrtAmKQW2c/JfGkb0PDjBYJomUtMuJQTcRKDUmL0LLiDDWevCzie7LYJGXOWl/BnLhvbq/sWgAAAABJRU5ErkJggg=="
                  />
                </span>
              </a-button>
            </div>
          </div>
        </div>

        <div class="links-container">
          <template v-if="userAvatar">
            <a-button type="link" class="go-register-btn" @click="showPasswordLogin = isQuickLogin">
              {{ isQuickLogin ? "账密登录" : "快捷登录" }}
            </a-button>
            <span class="link-divider"></span>
          </template>
          <a-button type="link" class="go-register-btn" @click="$router.push('/register')">
            注册账号
          </a-button>
        </div>
      </div>
    </div>

    <GeetestVerification
      riskType="puzzle"
      ref="geetestCaptchaRef"
      @verified="handleLoginAfterVerification"
      @error="handleCaptchaError"
    />

    <AgreementModal v-model:open="agreementModalOpen" :type="agreementType" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount } from "vue";
import { CheckOutlined } from "@ant-design/icons-vue";
import { useRouter } from "vue-router";
import { message } from "ant-design-vue";
import request from "../untils/request";
import { useUserStore } from "../stores/user";
import { websocketService } from "../untils/websocket";
import { isElectron, resizeWindow } from "../untils/electronHelper";
import GeetestVerification from "../components/GeetestVerification.vue";
import AgreementModal from "../components/AgreementModal.vue";

// 登录页固定浅色外观：即使处于夜间模式也不套用夜间样式
useHead({ htmlAttrs: { class: "auth-light" } });

const router = useRouter();
const isElectronEnv = ref(false);
const geetestCaptchaRef = ref<InstanceType<typeof GeetestVerification> | null>(null);

const isLoggedIn = ref(false);
const userAvatar = ref<string>("");
const userNickname = ref<string>("");

const loadCachedAvatar = () => {
  try {
    const cached = localStorage.getItem("user-avatar");
    if (cached) {
      userAvatar.value = cached;
    }
    const nickname = localStorage.getItem("user-nickname");
    if (nickname) {
      userNickname.value = nickname;
    } else {
      const saved = localStorage.getItem("login-remember");
      if (saved) {
        try {
          const info = JSON.parse(saved);
          userNickname.value = info.nickname || info.username || "";
        } catch {
          // 忽略损坏的缓存
        }
      }
    }
  } catch (e) {
    // localStorage 不可用时忽略
  }
};

interface LoginForm {
  username: string;
  password: string;
}
const loginForm = reactive<LoginForm>({
  username: "",
  password: "",
});

const loading = ref(false);
// 密码可见性切换
const showPassword = ref(false);

// 记住密码 / 自动登录
const rememberPassword = ref(false);
const autoLogin = ref(false);
const agreementChecked = ref(false);
const agreementModalOpen = ref(false);
const agreementType = ref<"service" | "privacy">("service");
const showPasswordLogin = ref(false);
const isQuickLogin = computed(() => !!userAvatar.value && !showPasswordLogin.value);

const openAgreement = (type: "service" | "privacy") => {
  agreementType.value = type;
  agreementModalOpen.value = true;
};

const handleEnterSubmit = () => {
  if (isQuickLogin.value) {
    handleQuickLogin();
  } else {
    handleLogin();
  }
};

const handleQuickLogin = () => {
  try {
    const saved = localStorage.getItem("login-remember");
    if (saved) {
      const info = JSON.parse(saved);
      loginForm.username = info.username || loginForm.username;
      loginForm.password = info.password || loginForm.password;
      rememberPassword.value = true;
    }
  } catch {
    // 忽略损坏的缓存
  }

  if (!loginForm.username || !loginForm.password) {
    message.warning("请先使用账号密码登录一次");
    return;
  }
  handleLogin(false);
};

const getBaseURL = () => {
  if (typeof window !== "undefined") {
    try {
      return localStorage.getItem("api-url") || "http://localhost:8080";
    } catch (e) {}
  }
  return "http://localhost:8080";
};

// 判断当前页面是否运行在 iframe 中
const isInIframe = (): boolean => {
  try {
    return window.self !== window.top;
  } catch (e) {
    // 跨域访问 window.top 会抛异常，此时也视为 iframe 环境
    return true;
  }
};

// 处理 OAuth 回调结果（iframe 场景：新窗口授权成功后由回调页 postMessage 通知）
const handleOAuthResult = (event: MessageEvent) => {
  if (!event.data || event.data.type !== "oauth-login-success") return;
  window.removeEventListener("message", handleOAuthResult);
  const redirect = event.data.redirect || "/message";
  // token 已写入同源 Cookie，iframe 内直接跳转到目标页
  const separator = redirect.includes("?") ? "&" : "?";
  window.location.href = `${redirect}${separator}version=beta`;
};

const handleQQLogin = async () => {
  try {
    const baseURL = getBaseURL();
    const qqAuthUrl = `${baseURL}/auth/qq`;

    if (isInIframe()) {
      // 第三方授权页（qq.wch666.com）禁止被 iframe 嵌入（X-Frame-Options），
      // 需在新窗口完成授权，授权成功后回调页会 postMessage 通知本窗口，再在 iframe 内跳转。
      const oauthWin = window.open(qqAuthUrl, "_blank");
      if (!oauthWin) {
        // 弹窗被拦截：降级为顶层窗口跳转完成授权
        try {
          window.top!.location.href = qqAuthUrl;
        } catch (e) {
          message.error("QQ登录跳转失败，请允许弹出窗口");
        }
        return;
      }
      window.addEventListener("message", handleOAuthResult);
    } else {
      window.location.href = qqAuthUrl;
    }
  } catch (error) {
    message.error("QQ登录跳转失败");
  }
};

const handleWechatLogin = async () => {
  message.info("微信登录暂未开放");
};

const handleWeiboLogin = async () => {
  message.info("微博登录暂未开放");
};

const validateForm = (requireAgreement = true): boolean => {
  if (!loginForm.username && !loginForm.password) {
    message.error("请输入用户名或者邮箱和密码");
    return false;
  }
  if (!loginForm.username.trim()) {
    message.error("请输入用户名或者邮箱");
    return false;
  }
  if (!loginForm.password) {
    message.error("请输入密码");
    return false;
  }
  if (loginForm.password.length < 6) {
    message.error("密码至少6位");
    return false;
  }
  if (requireAgreement && !agreementChecked.value) {
    message.warning("请先阅读并同意服务协议和极物聊天隐私保护指引");
    return false;
  }
  return true;
};

const handleLogin = async (requireAgreement = true) => {
  if (!validateForm(requireAgreement)) return;
  if (loading.value) return;

  loading.value = true;

  // 统一走极验验证码（桌面端 + Web 端）
  try {
    const configRes = await request.get("/auth/geetest-config");
    const captchaId = configRes.data.captchaId || configRes.data.encryptedCaptchaId;

    if (geetestCaptchaRef.value) {
      const success = await geetestCaptchaRef.value.showCaptcha(captchaId);
      if (!success) {
        message.error("验证码加载失败，请刷新页面重试");
        loading.value = false;
        return;
      }
    } else {
      // 极验组件未就绪，直接登录（兜底）
      await doLogin();
    }
  } catch (error: any) {
    message.error("验证码加载失败");
    loading.value = false;
    return;
  }
};

/**
 * 实际执行登录请求
 * @param geetestData 极验验证码结果（桌面端为 undefined，直接账号密码登录）
 */
const doLogin = async (geetestData?: any) => {
  try {
    const payload: Record<string, any> = {
      username: loginForm.username,
      password: loginForm.password,
    };
    if (geetestData) {
      payload.geetestData = geetestData;
    }

    const response = await request.post("/auth/login", payload);

    const userStore = useUserStore();
    // skipFetch=true：跳过 login 内部的串行拉取，改为下面「并行预热」，
    // 避免 message 页挂载后才开始拉用户信息，造成进入聊天页明显变慢。
    await userStore.login(response.data.token, true);

    // 并行预热：拉取用户信息（写入 store），让 message 页 initializeAuth 直接复用，
    // 无需再等一次 /users/profile 往返。失败不阻塞登录流程。
    const warmupPromise = userStore.fetchUserInfo().catch((e) => {
      console.warn("登录预热用户信息失败:", e);
      return null;
    });

    // 记住密码 / 自动登录：保存到 localStorage
    try {
      if (rememberPassword.value) {
        localStorage.setItem(
          "login-remember",
          JSON.stringify({
            username: loginForm.username,
            password: loginForm.password,
            autoLogin: autoLogin.value,
          }),
        );
      } else {
        localStorage.removeItem("login-remember");
      }
    } catch (e) {
      console.warn("保存登录信息失败:", e);
    }

    if (response.data.user?.avatar) {
      try {
        localStorage.setItem("user-avatar", response.data.user.avatar);
      } catch (e) {
        console.warn("无法缓存用户头像到 localStorage:", e);
      }
    }
    if (response.data.user?.nickname) {
      try {
        localStorage.setItem("user-nickname", response.data.user.nickname);
      } catch (e) {
        console.warn("无法缓存用户昵称到 localStorage:", e);
      }
    }
    websocketService.connect().catch((wsError) => {
      console.error("WebSocket 连接失败:", wsError);
    });
    // 等待用户信息预热完成再跳转：此时 store 里已有 user，
    // message 页 onMounted 的 initializeAuth 会直接命中，不再发起额外请求。
    await warmupPromise;
    router.push("/message");
  } catch (error: any) {
    if (error.response?.data?.data?.message) {
      message.error(error.response.data.data.message);
    } else {
      message.error("登录失败，请重试");
    }
  } finally {
    loading.value = false;
  }
};

const handleLoginAfterVerification = async (captchaResult: any) => {
  await doLogin(captchaResult);
};

const handleCaptchaError = (error: any) => {
  console.error("验证码错误:", error);
  loading.value = false;
};

onMounted(async () => {
  isElectronEnv.value = isElectron();

  // 桌面端：恢复登录窗口尺寸（退出登录后从 message 全屏恢复为紧凑登录框）
  if (isElectronEnv.value) {
    resizeWindow("login");
  }

  loadCachedAvatar();
  if (userAvatar.value) {
    isLoggedIn.value = true;
  }

  // 加载记住密码 / 自动登录信息
  try {
    const saved = localStorage.getItem("login-remember");
    if (saved) {
      const info = JSON.parse(saved);
      if (info.username) {
        loginForm.username = info.username;
        loginForm.password = info.password || "";
        rememberPassword.value = true;
        autoLogin.value = !!info.autoLogin;
      }
    }
  } catch (e) {
    console.warn("加载记住密码信息失败:", e);
  }

  const userStore = useUserStore();
  await userStore.initializeAuth();
  if (userStore.token) {
    setTimeout(() => {
      router.replace("/message");
    }, 800);
  }
});

onBeforeUnmount(() => {
  // 清理第三方登录结果监听，避免残留监听器
  window.removeEventListener("message", handleOAuthResult);
});
</script>

<style scoped lang="scss">
/* ===== 桌面端：极物聊天品牌登录 · 简洁无渐变 ===== */
.electron-login {
  --brand-900: #4c1d95; // 最深紫（标题）
  --brand-700: #6d28d9; // 深紫（主色）
  --brand-500: #8b5cf6; // 品牌紫
  --brand-400: #a78bfa; // 浅紫
  --brand-100: #ede9fe; // 极浅紫（背景）
  --brand-50: #f5f3ff; // 最浅紫

  // 文字统一使用黑色系
  --ink-900: #000000; // 标题黑
  --ink-700: #1a1a1a; // 正文黑
  --ink-500: #333333; // 次要黑
  --ink-300: #7a86a8; // 占位符蓝灰

  width: 100%;
  max-width: 360px;
  margin: 0 auto;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0;
  box-sizing: border-box;
  background: var(--card-bg); /* 纯白背景，无渐变 */
}

.electron-brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 16px;

  .electron-logo {
    width: 56px;
    height: 56px;
    object-fit: contain;
    border-radius: 14px;
    margin-bottom: 10px;
    background: var(--bg-tertiary); /* 扁平占位 */
    box-shadow: 0 4px 14px rgba(139, 92, 246, 0.18);
  }

  .electron-title {
    font-size: 22px;
    font-weight: 700;
    color: var(--ink-900);
    margin: 0 0 6px 0;
    letter-spacing: 1px;
  }

  .electron-subtitle {
    font-size: 12px;
    color: var(--ink-500);
    margin: 0;
    letter-spacing: 2px;
    font-weight: 400;
  }
}

/* 扁平输入框，无渐变，无阴影 */
.electron-field {
  width: 100%;
  height: 48px;
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  background: var(--bg-tertiary);
  margin-bottom: 10px;
  padding: 0 14px;
  box-sizing: border-box;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    box-shadow 0.2s ease;

  &:hover {
    border-color: #c4b5fd;
    background: var(--card-bg);
  }

  &:focus-within {
    border-color: var(--brand-500);
    background: var(--card-bg);
    box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.14); /* 极简光晕 */
  }

  .electron-field-icon {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    color: #b8b8b8;
    transition: color 0.2s ease;
  }

  &:focus-within .electron-field-icon {
    color: var(--brand-500);
  }

  .electron-input {
    flex: 1;
    height: 100%;
    border: none;
    outline: none;
    background: transparent;
    font-size: 14px;
    color: var(--ink-700);
    text-align: left;
    min-width: 0;

    &::placeholder {
      color: var(--ink-300);
      text-align: left;
      font-weight: 400;
    }
  }

  .electron-field-eye {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #b8b8b8;
    cursor: pointer;
    transition: color 0.2s ease;

    svg {
      width: 18px;
      height: 18px;
    }

    &:hover,
    &.active {
      color: var(--brand-500);
    }
  }
}

/* 纯色按钮，无渐变，无阴影 */
.electron-login-btn {
  width: 100%;
  height: 48px;
  border: none;
  border-radius: 10px;
  background: var(--brand-500); /* 纯色，无渐变 */
  color: #ffffff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  margin-top: 6px;
  letter-spacing: 2px;
  box-shadow: 0 4px 12px rgba(139, 92, 246, 0.28);
  transition:
    background 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.1s ease,
    opacity 0.2s ease;

  &:hover:not(:disabled) {
    background: var(--brand-700); /* 纯色加深，无渐变 */
    box-shadow: 0 6px 16px rgba(109, 40, 217, 0.34);
  }

  &:active:not(:disabled) {
    background: var(--brand-900);
    transform: translateY(1px);
    box-shadow: 0 2px 8px rgba(76, 29, 149, 0.3);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    background: var(--brand-400);
    box-shadow: none;
  }
}

.electron-options {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;

  .electron-checkbox {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--ink-500);
    cursor: pointer;
    user-select: none;

    input[type="checkbox"] {
      width: 14px;
      height: 14px;
      cursor: pointer;
      accent-color: var(--brand-500);
    }
  }
}

.electron-links {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 10px;

  .electron-link {
    font-size: 13px;
    color: var(--text-primary);
    cursor: pointer;
    transition: color 0.2s ease;
    text-decoration: none;

    &:hover {
      color: var(--text-primary);
      text-decoration: underline;
    }
  }
}

.login-container {
  width: 100%;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  padding: 0 20px;
  background: #f7f9fc;
  flex-direction: column;
  overflow: hidden;

  &.electron-mode {
    .login-card {
      width: 100%;
      max-width: 360px;
      padding: 18px 20px 14px;
      margin: 0 auto;
      border: none;
      box-shadow: none;
      background: transparent;
    }

    .login-header {
      margin-bottom: 14px;
    }

    .login-header:not(.account-header) {
      margin-bottom: 12px;

      .login-brand-logo {
        width: 48px;
        height: 48px;
        margin-bottom: 6px;
      }

      h2 {
        font-size: 20px;
        margin-bottom: 4px;
      }

      p {
        font-size: 12px;
      }
    }

    .login-form {
      .form-item {
        margin-bottom: 10px;
      }

      :deep(.ant-input) {
        height: 36px;
      }

      :deep(.ant-input-affix-wrapper) {
        height: 36px;
      }
    }

    .login-submit-btn {
      height: 38px;
    }

    .social-login-container {
      margin-top: 6px;
      padding-top: 6px;
    }

    .social-login-title {
      margin-bottom: 10px;
    }

    flex: 1;
    min-height: 0;
    height: auto;
    padding: 0;
    background: transparent;
    align-items: center;
    justify-content: flex-start;
  }

  &.electron-mode.quick-mode {
    justify-content: center;
  }
}

.login-card {
  width: 500px;
  padding: 48px 44px 40px;
  background: var(--card-bg);
  border-radius: 20px;
  border: 1px solid var(--border-color);
  box-sizing: border-box;
  position: relative;
  z-index: 10;
  margin-top: 40px;

  &.electron-card {
    width: 100%;
    max-width: 100%;
    padding: 8px 30px 5px 30px;
    background: transparent;
    border: none;
    border-radius: 0;
    box-shadow: none;
    margin-top: 0;
  }
}

.login-wrapper {
  width: 100%;
  display: flex;
  flex-direction: column;
}

.account-header {
  margin-bottom: 14px;

  .account-nickname {
    font-size: 18px;
  }

  .user-avatar {
    width: 64px;
    height: 64px;
  }

  .quick-login-actions {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    margin-top: 12px;

    .auto-login-row {
      display: inline-flex;
      margin: 0;
      font-size: 13px;
      color: #4a5578;
    }

    .quick-login-btn {
      width: 100%;
      max-width: 240px;
      height: 42px;
      margin: 0;
    }
  }
}

.login-header {
  text-align: center;
  margin-bottom: 28px;

  .login-brand-logo {
    width: 64px;
    height: 64px;
    object-fit: contain;
    margin-bottom: 10px;
  }

  .user-avatar {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    object-fit: cover;
  }

  h2 {
    font-size: 24px;
    font-weight: 700;
    color: #1677ff;
    margin: 0 0 6px 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;

    .header-logo {
      width: 28px;
      height: 28px;
      object-fit: contain;
      border-radius: 6px;
    }
  }

  p {
    font-size: 14px;
    color: #4a5578;
    margin: 0;
    letter-spacing: 0.5px;
  }
}

.login-form {
  .account-password-title {
    font-size: 13px;
    font-weight: 600;
    color: #4a5578;
    text-align: center;
    margin-bottom: 12px;
  }

  .form-item {
    margin-bottom: 16px;
  }

  :deep(.ant-input) {
    height: 42px;
    border-radius: 12px;
    border: 1px solid #e5e6eb;
    background: var(--card-bg);
    font-size: 14px;
    text-align: center;
    transition: all 0.3s ease;

    &:hover {
      border-color: #4f9eff;
    }

    &:focus {
      border-color: #1677ff;
      box-shadow: 0 0 0 4px rgba(22, 119, 255, 0.08);
    }

    &::placeholder {
      text-align: center;
      color: #7a86a8;
    }
  }

  :deep(.ant-input-affix-wrapper) {
    height: 42px;
    border-radius: 12px;
    border: 1px solid #e5e6eb;
    background: var(--card-bg);
    transition: all 0.3s ease;
    padding: 0 11px;

    &:hover {
      border-color: #4f9eff;
    }

    &:focus-within {
      border-color: #1677ff;
      box-shadow: 0 0 0 4px rgba(22, 119, 255, 0.08);
    }

    .ant-input {
      height: auto;
      border: none;
      box-shadow: none;
      text-align: center;

      &:focus {
        box-shadow: none;
      }
    }

    .ant-input-password-icon {
      color: #bfbfbf;
      font-size: 16px;

      &:hover {
        color: #1677ff;
      }
    }
  }

  :deep(.ant-input-prefix),
  :deep(.ant-input-suffix) {
    display: none;
  }

  :deep(.ant-input-affix-wrapper .ant-input-suffix) {
    display: flex;
  }
}

.login-submit-btn {
  width: 100%;
  height: 42px;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  border: none;
  box-shadow: 0 4px 16px rgba(22, 119, 255, 0.25);
  transition: all 0.3s ease;

  &.electron-btn {
    background: #1677ff;
    box-shadow: none;
  }

  &.ant-btn-disabled,
  &[disabled] {
    background: #8fc4ff !important;
    color: #ffffff !important;
    border-color: #8fc4ff !important;
    box-shadow: none !important;
    cursor: not-allowed;
  }
}

.links-container {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 4px;
  margin-top: 10px;
  font-size: 14px;
  color: #4a5578;
}

.link-divider {
  width: 1px;
  height: 12px;
  background: rgba(74, 85, 120, 0.28);
  margin: 0 2px;
}

.custom-checkbox {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #4a5578;
  cursor: pointer;

  .native-checkbox {
    position: absolute;
    width: 0;
    height: 0;
    opacity: 0;
  }

  .checkbox-box {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    border: 1px solid #d9d9d9;
    background: #ffffff;
    color: #ffffff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    font-size: 10px;
    transition: background 0.2s ease;
  }

  .native-checkbox:checked + .checkbox-box {
    background: #1677ff;
  }
}

.agreement-row {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: center;
  gap: 4px;
  margin: 10px 0 0;
  line-height: 1.5;
  text-align: center;
  white-space: nowrap;
}

.agreement-link {
  color: #1677ff;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

.form-options {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin: -4px 0 14px;
}

.go-register-btn {
  padding: 0 4px;
  height: auto;
  font-weight: 500;
  font-size: 14px;
  transition: all 0.3s ease;

  &:hover {
    color: #0a58ca !important;
  }
}

.social-login-container {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid rgba(74, 85, 120, 0.24);
  text-align: center;
}

.social-login-title {
  font-size: 13px;
  color: #4a5578;
  margin-bottom: 16px;
  letter-spacing: 1px;
}

.social-login-buttons {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 18px;
}

.social-login-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.social-login-btn {
  padding: 0 !important;
  margin: 0 !important;
  border: none !important;
  background: transparent !important;
  height: auto !important;
  display: flex !important;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  color: var(--text-primary) !important;
  font-size: 14px;
  transition: transform 0.2s ease;
}

.social-icon-wrapper {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 0;
}

.social-icon-img {
  width: 25px;
  height: 25px;
  display: block;
  object-fit: contain;
  border-radius: 4px;
  flex-shrink: 0;
}

.social-text {
  font-size: 13px;
  color: #9499a0;
  line-height: 1;
  white-space: nowrap;
}

.user-avatar-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.user-avatar {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid #e5e6eb;
}
</style>
