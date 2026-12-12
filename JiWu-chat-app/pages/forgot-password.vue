<template>
  <div
    :class="['forgot-password-container', { 'electron-mode': isElectronEnv }]"
    @keyup.enter="handleEnterKey"
  >
    <!-- ===== 桌面端：QQ 式简洁找回密码 ===== -->
    <div v-if="isElectronEnv" class="electron-forgot">
      <div class="electron-brand">
        <img src="../public/jiwuchat-elctron.png" alt="" class="electron-logo" />
        <h1 class="electron-title">找回密码</h1>
        <p class="electron-subtitle">验证注册邮箱，重设你的登录密码</p>
      </div>

      <!-- 步骤 0：仅邮箱 -->
      <template v-if="activeStep === 0">
        <div class="electron-field">
          <svg class="electron-field-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Zm2 .4V18h14V6.4l-6.4 4.2a2 2 0 0 1-2.2 0L5 6.4ZM6.7 6l5.3 3.5L17.3 6H6.7Z"
              fill="currentColor"
            />
          </svg>
          <input
            v-model="verifyForm.email"
            type="email"
            class="electron-input"
            placeholder="请输入注册邮箱"
            autocomplete="email"
            :disabled="loading"
            @blur="validateEmailFormat"
          />
        </div>

        <button class="electron-submit-btn" :disabled="loading" @click="handleEmailNext">
          {{ loading ? "发送中..." : "下一步" }}
        </button>
      </template>

      <!-- 步骤 1：验证码（独立界面） -->
      <template v-else-if="activeStep === 1">
        <p class="electron-step-tip">验证码已发送至 {{ verifyForm.email }}</p>
        <div class="electron-field">
          <svg class="electron-field-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 2 4 6v6c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10V6l-8-4Zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm3.5 9h-7v-1c0-1.7 1.6-3 3.5-3s3.5 1.3 3.5 3v1Z"
              fill="currentColor"
            />
          </svg>
          <input
            v-model="verifyForm.verificationCode"
            type="text"
            class="electron-input"
            placeholder="请输入6位验证码"
            maxlength="6"
            inputmode="numeric"
            :disabled="loading"
          />
          <span
            class="electron-field-code"
            :class="{ disabled: verificationBtnDisabled || loading }"
            @click="handleSendCodeClick(true)"
          >
            {{ verificationBtnText }}
          </span>
        </div>

        <button class="electron-submit-btn" :disabled="loading" @click="handleVerifySubmit">
          {{ loading ? "验证中..." : "验证并继续" }}
        </button>
        <p class="electron-step-back" @click="activeStep = 0">返回修改邮箱</p>
      </template>

      <!-- 步骤 2：重置密码 -->
      <template v-else-if="activeStep === 2">
        <div class="electron-field">
          <svg class="electron-field-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M7 10V8a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h1Zm2 0h6V8a3 3 0 0 0-6 0v2Z"
              fill="currentColor"
            />
          </svg>
          <input
            v-model="resetForm.newPassword"
            type="password"
            class="electron-input"
            placeholder="请设置新密码（8位以上）"
            autocomplete="new-password"
            :disabled="loading"
          />
        </div>

        <div class="electron-field">
          <svg class="electron-field-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M7 10V8a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h1Zm2 0h6V8a3 3 0 0 0-6 0v2Z"
              fill="currentColor"
            />
          </svg>
          <input
            v-model="resetForm.confirmPassword"
            type="password"
            class="electron-input"
            placeholder="请再次输入新密码"
            autocomplete="new-password"
            :disabled="loading"
          />
        </div>

        <button class="electron-submit-btn" :disabled="loading" @click="handleResetSubmit">
          {{ loading ? "提交中..." : "确认重置密码" }}
        </button>
      </template>

      <!-- 步骤 3：成功 -->
      <template v-else-if="activeStep === 3">
        <div class="electron-success">
          <i class="iconfont icon-duihao electron-success-icon"></i>
          <p class="electron-success-title">密码重置成功</p>
          <p class="electron-success-sub">请使用新密码登录</p>
          <button class="electron-submit-btn" @click="goToLogin">返回登录</button>
        </div>
      </template>

      <div v-if="activeStep !== 3" class="electron-links">
        <span class="electron-link" @click="goToLogin">已记得密码？前往登录</span>
      </div>
    </div>

    <!-- ===== Web 端：保持原有布局 ===== -->
    <div v-else class="forgot-password-wrapper">
      <div class="forgot-password-header">
        <h2>找回密码</h2>
      </div>

      <div v-if="activeStep === 0" class="step-content">
        <a-form
          :model="verifyForm"
          :rules="verifyRules"
          ref="verifyFormRef"
          class="forgot-password-form"
          @submit.prevent
        >
          <a-form-item prop="email">
            <a-input
              :value="verifyForm.email"
              placeholder="请输入您的注册邮箱"
              size="large"
              class="input-item"
              :disabled="loading"
              @update:value="verifyForm.email = $event"
            />
          </a-form-item>

          <a-form-item>
            <a-button
              type="primary"
              @click="handleEmailNext"
              class="submit-btn"
              :loading="loading"
              size="large"
              block
            >
              下一步
            </a-button>
          </a-form-item>
        </a-form>
      </div>

      <!-- Web 步骤1：验证码独立界面 -->
      <div v-if="activeStep === 1" class="step-content">
        <p class="step-tip">验证码已发送至 {{ verifyForm.email }}</p>
        <a-form
          :model="verifyForm"
          class="forgot-password-form"
          @submit.prevent
        >
          <a-form-item prop="verificationCode">
            <a-input
              :value="verifyForm.verificationCode"
              placeholder="请输入6位验证码"
              size="large"
              class="input-item"
              :maxlength="6"
              :disabled="loading"
              @update:value="verifyForm.verificationCode = $event"
            >
              <template #suffix>
                <span
                  @click="handleSendCodeClick(true)"
                  :class="['verification-text', { disabled: verificationBtnDisabled || loading }]"
                >
                  {{ verificationBtnText }}
                </span>
              </template>
            </a-input>
          </a-form-item>

          <a-form-item>
            <a-button
              type="primary"
              @click="handleVerifySubmit"
              class="submit-btn"
              :loading="loading"
              size="large"
              block
            >
              验证并继续
            </a-button>
            <a-button type="link" @click="activeStep = 0" block>返回修改邮箱</a-button>
          </a-form-item>
        </a-form>
      </div>

      <!-- Web 步骤2：重置密码 -->
      <div v-if="activeStep === 2" class="step-content">
        <a-form
          :model="resetForm"
          :rules="resetRules"
          ref="resetFormRef"
          class="forgot-password-form"
          @submit.prevent
        >
          <a-form-item prop="newPassword">
            <a-input-password
              :value="resetForm.newPassword"
              placeholder="请设置新密码"
              size="large"
              class="input-item"
              :disabled="loading"
              @update:value="resetForm.newPassword = $event"
            />
          </a-form-item>

          <a-form-item prop="confirmPassword">
            <a-input-password
              :value="resetForm.confirmPassword"
              placeholder="请再次输入新密码"
              size="large"
              class="input-item"
              :disabled="loading"
              @update:value="resetForm.confirmPassword = $event"
            />
          </a-form-item>

          <a-form-item>
            <a-button
              type="primary"
              @click="handleResetSubmit"
              class="submit-btn"
              :loading="loading"
              size="large"
              block
            >
              确认重置密码
            </a-button>
          </a-form-item>
        </a-form>
      </div>

      <div v-if="activeStep === 3" class="step-content success-content">
        <a-result status="success" title="密码重置成功" sub-title="请使用新密码登录">
          <template #extra>
            <a-button type="primary" @click="goToLogin" size="large"> 返回登录 </a-button>
          </template>
        </a-result>
      </div>

      <p class="login-link" v-if="activeStep !== 3">
        已记得密码？
        <a-button type="link" @click="goToLogin" :disabled="loading"> 前往登录 </a-button>
      </p>
    </div>

    <GeetestVerification
      riskType="puzzle"
      ref="geetestCaptchaRef"
      @verified="handleSendEmailCodeAfterVerification"
      @error="handleGeetestError"
      @loaded="handleGeetestLoaded"
    />
  </div>
</template>

<script setup lang="ts">
import { getErrorMessage } from "../untils/errorMessage";
import { ref, watch, onMounted, toRef } from "vue";
import { useRouter } from "vue-router";
import { message } from "ant-design-vue";
import request from "../untils/request";
import { useEmailVerification } from "../composables/useEmailVerification";
import { isElectron } from "../untils/electronHelper";

const router = useRouter();

const isElectronEnv = ref(false);

// 找回密码页固定浅色外观：即使处于夜间模式也不套用夜间样式
useHead({ htmlAttrs: { class: "auth-light" } });

const activeStep = ref(0);

const verifyForm = ref({
  email: "",
  verificationCode: "",
});
const verifyFormRef = ref();
const resetForm = ref({
  newPassword: "",
  confirmPassword: "",
});
const resetFormRef = ref();
const loading = ref(false);
const geetestCaptchaRef = ref();
const emailRef = toRef(verifyForm.value, "email");

onMounted(() => {
  isElectronEnv.value = isElectron();

  // 在 Electron 环境中调整窗口尺寸
  if (isElectronEnv.value && window.electronAPI?.resizeWindow) {
    window.electronAPI.resizeWindow("forgot-password");
  }
});

const {
  isEmailValid,
  verificationBtnText,
  verificationBtnDisabled,
  validateEmailFormat,
  loadGeetestSDK,
  handleSendEmailCodeAfterVerification,
  handleSendCodeClick,
  handleGeetestError,
  handleGeetestLoaded,
} = useEmailVerification({
  request,
  geetestCaptchaRef,
  email: emailRef,
});

watch(
  () => verifyForm.value.email,
  (newVal) => {
    isEmailValid.value = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newVal);
  },
  { immediate: true },
);

const verifyRules = {
  email: [
    { required: true, message: "请输入邮箱", trigger: "blur" },
    { type: "email", message: "请输入正确的邮箱格式", trigger: "blur" },
  ],
  verificationCode: [
    { required: true, message: "请输入验证码", trigger: "blur" },
    { pattern: /^\d{6}$/, message: "验证码为6位数字", trigger: "blur" },
  ],
};

const resetRules = {
  newPassword: [
    { required: true, message: "请输入新密码", trigger: "blur" },
    { min: 8, message: "密码至少8位", trigger: "blur" },
  ],
  confirmPassword: [
    { required: true, message: "请确认密码", trigger: "blur" },
    {
      validator: (rule: any, value: string, callback: Function) => {
        if (value !== resetForm.value.newPassword) {
          callback(new Error("两次输入密码不一致"));
        } else {
          callback();
        }
      },
      trigger: "blur",
    },
  ],
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 步骤0：校验邮箱并发送验证码，进入步骤1（验证码独立界面） */
const handleEmailNext = async () => {
  const email = verifyForm.value.email.trim();
  if (!email) {
    message.warning("请输入注册邮箱");
    return;
  }
  if (!EMAIL_REGEX.test(email)) {
    message.warning("请输入正确的邮箱格式");
    return;
  }
  // handleSendCodeClick 内部会走极验 → 发送验证码
  await handleSendCodeClick(true);
  activeStep.value = 1;
};

const handleVerifySubmit = async () => {
  // 步骤1：只校验验证码
  if (!/^\d{6}$/.test(verifyForm.value.verificationCode)) {
    message.warning("请输入6位邮箱验证码");
    return;
  }

  loading.value = true;
  try {
    const response = await request.post("/auth/verify-reset-code", verifyForm.value);
    message.success(response.data?.message || "验证成功");
    activeStep.value = 2;
  } catch (err: any) {
    message.error(getErrorMessage(err, "验证失败"));
  } finally {
    loading.value = false;
  }
};

const handleResetSubmit = async () => {
  if (isElectronEnv.value) {
    if (!resetForm.value.newPassword || resetForm.value.newPassword.length < 8) {
      message.warning("密码至少 8 位");
      return;
    }
    if (resetForm.value.confirmPassword !== resetForm.value.newPassword) {
      message.warning("两次输入的密码不一致");
      return;
    }
  } else {
    const valid = await resetFormRef.value?.validate().catch(() => false);
    if (!valid) return;
  }

  loading.value = true;
  try {
    const response = await request.post("/auth/reset-password", {
      ...verifyForm.value,
      newPassword: resetForm.value.newPassword,
    });
    message.success(response.data?.message || "密码重置成功");
    activeStep.value = 3;
  } catch (err: any) {
    message.error(getErrorMessage(err, "重置失败"));
  } finally {
    loading.value = false;
  }
};

/** 回车提交：按当前步骤分派，避免重置密码步骤误触发验证码校验 */
const handleEnterKey = () => {
  if (activeStep.value === 0) handleEmailNext();
  else if (activeStep.value === 1) handleVerifySubmit();
  else if (activeStep.value === 2) handleResetSubmit();
};

const goToLogin = () => router.push("/login");
</script>

<style scoped lang="scss">
/* ===== 桌面端：与登录/注册一致的品牌风格 ===== */
.electron-forgot {
  --brand-900: #4c1d95;
  --brand-700: #6d28d9;
  --brand-500: #8b5cf6;
  --brand-400: #a78bfa;
  --brand-100: #ede9fe;
  --brand-50: #f5f3ff;
  --ink-900: #000000;
  --ink-700: #1a1a1a;
  --ink-500: #333333;
  --ink-300: #999999;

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
  background: var(--card-bg);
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
    background: var(--bg-tertiary);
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

  .electron-step-tip {
    font-size: 12px;
    color: var(--ink-500);
    margin: 0 0 4px;
  }

  .electron-step-back {
    margin: 12px 0 0;
    text-align: center;
    font-size: 12px;
    color: var(--ink-500);
    cursor: pointer;

    &:hover {
      color: var(--brand-primary);
    }
  }
}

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
    box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.14);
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

  .electron-field-code {
    margin-left: 4px;
    font-size: 13px;
    color: var(--brand-700);
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
    transition: color 0.2s ease;

    &:hover:not(.disabled) {
      color: var(--brand-900);
    }

    &.disabled {
      color: var(--ink-300);
      cursor: not-allowed;
    }
  }
}

.electron-submit-btn {
  width: 100%;
  height: 48px;
  border: none;
  border-radius: 10px;
  background: var(--brand-500);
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
    background: var(--brand-700);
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

    &:hover {
      color: var(--text-primary);
      text-decoration: underline;
    }
  }
}

.electron-success {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px 0;

  .electron-success-icon {
    font-size: 56px;
    color: #22c55e;
    margin-bottom: 16px;
  }

  .electron-success-title {
    font-size: 18px;
    font-weight: 600;
    color: var(--ink-900);
    margin: 0 0 6px 0;
  }

  .electron-success-sub {
    font-size: 13px;
    color: var(--ink-500);
    margin: 0 0 20px 0;
  }
}

.forgot-password-container {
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
    flex: 1;
    min-height: 0;
    height: auto;
    padding: 0;
    background: #ffffff;
    align-items: stretch;
    justify-content: flex-start;
    overflow: hidden;
  }
}

.forgot-password-wrapper {
  width: 500px;
  padding: 48px 44px 40px;
  background: var(--card-bg);
  border-radius: 20px;
  border: 1px solid var(--border-color);
  box-sizing: border-box;
  margin-top: 40px;

  &.electron-card {
    width: 100%;
    max-width: 100%;
    padding: 30px;
    background: transparent;
    border: none;
    border-radius: 0;
    box-shadow: none;
    margin-top: 0;
  }
}

.forgot-password-header {
  text-align: center;
  margin-bottom: 28px;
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
      width: 32px;
      height: 32px;
      object-fit: contain;
      border-radius: 6px;
    }
  }
}

.step-content {
  margin-bottom: 16px;

  .step-tip {
    font-size: 12px;
    color: var(--text-secondary);
    margin: 0 0 16px;
  }
}

.forgot-password-form {
  :deep(.ant-form-item) {
    margin-bottom: 20px;
  }
  :deep(.ant-input) {
    height: 42px;
    border-radius: 12px;
    border: 1px solid #e5e6eb;
    background: var(--card-bg);
    font-size: 14px;
    text-align: center;
    box-shadow: none;

    &::placeholder {
      text-align: center;
    }
  }
  :deep(.ant-input:focus) {
    border-color: #1677ff;
    box-shadow: 0 0 0 4px rgba(22, 119, 255, 0.08);
  }
  :deep(.ant-input-affix-wrapper) {
    height: 42px;
    border-radius: 12px;
    border: 1px solid #e5e6eb;
    background: var(--card-bg);
    padding: 0 11px;

    &:hover {
      border-color: #4f9eff;
    }

    &:focus,
    &:focus-within {
      border-color: #1677ff;
      box-shadow: 0 0 0 4px rgba(22, 119, 255, 0.08);
    }

    .ant-input {
      height: auto;
      border: none;
      box-shadow: none;
      text-align: left;
    }
  }

  /* 聚焦态由组件类控制，必须写完整选择器，不能用 &-focused 拼接 */
  :deep(.ant-input-affix-wrapper-focused) {
    border-color: #1677ff;
    box-shadow: 0 0 0 4px rgba(22, 119, 255, 0.08);
  }
  .verification-text {
    font-size: 14px;
    color: #1677ff;
    font-weight: 500;
    cursor: pointer;
  }
  .verification-text.disabled {
    color: #a8abb2;
    cursor: not-allowed;
  }
  .submit-btn {
    width: 100%;
    height: 42px;
    border-radius: 12px;
    font-size: 15px;
    font-weight: 600;
    background: #1677ff;
    border: none;
    box-shadow: none;
  }
}

.login-link {
  margin-top: 12px;
  font-size: 14px;
  color: var(--text-secondary);
  text-align: center;
  :deep(.ant-btn-link) {
    color: #1677ff !important;
    padding: 0;
    font-weight: 500;
  }
}

.success-content {
  text-align: center;
}

// 响应式设计
@media (max-width: 768px) {
  .forgot-password-wrapper {
    width: 90%;
    padding: 30px 20px;
  }
}
</style>
