<template>
  <a-modal
    v-model:open="modalOpen"
    :title="title"
    :width="680"
    :footer="null"
    centered
    :body-style="{ maxHeight: '60vh', overflowY: 'auto' }"
    class="agreement-modal"
  >
    <div class="agreement-content">
      <p class="agreement-updated">更新日期：2026年12月12日</p>

      <section v-for="section in sections" :key="section.title" class="agreement-section">
        <h3>{{ section.title }}</h3>
        <p v-for="(paragraph, index) in section.paragraphs" :key="index">{{ paragraph }}</p>
      </section>

      <p class="agreement-footnote">如对本协议有疑问，可通过应用内反馈入口联系我们。</p>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { computed } from "vue";

type AgreementType = "service" | "privacy";

interface Props {
  open: boolean;
  type?: AgreementType;
}

interface AgreementSection {
  title: string;
  paragraphs: string[];
}

const props = withDefaults(defineProps<Props>(), {
  type: "service",
});

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

const modalOpen = computed({
  get: () => props.open,
  set: (value: boolean) => emit("update:open", value),
});

const title = computed(() =>
  props.type === "privacy" ? "极物聊天隐私保护指引" : "极物聊天服务协议"
);

const serviceSections: AgreementSection[] = [
  {
    title: "一、服务说明",
    paragraphs: [
      "极物聊天为用户提供即时通讯、好友与群组管理、文件分享等功能。你应按照法律法规及本协议的约定使用本服务。",
      "部分功能可能需要联网使用，具体以客户端实际提供的功能为准。",
    ],
  },
  {
    title: "二、账号与安全",
    paragraphs: [
      "你应妥善保管账号、密码及验证信息，因保管不当造成的损失由你自行承担。",
      "如发现账号异常或存在未经授权的使用，请及时通过应用内反馈入口联系我们。",
    ],
  },
  {
    title: "三、用户行为规范",
    paragraphs: [
      "你不得利用本服务发布违法违规、侵犯他人权益、骚扰、欺诈或虚假的信息，不得干扰本服务的正常运行。",
      "对于违反上述约定的行为，我们有权采取限制功能、暂停或终止账号等措施。",
    ],
  },
  {
    title: "四、知识产权",
    paragraphs: [
      "极物聊天客户端、界面设计、标识及相关内容的知识产权归相应权利人所有。未经许可，你不得复制、修改或用于商业用途。",
    ],
  },
  {
    title: "五、服务变更与终止",
    paragraphs: [
      "因产品升级、维护或运营调整，我们可能变更、暂停或终止部分功能。我们会尽可能提前提示，但无需对不可抗力导致的中断承担责任。",
    ],
  },
];

const privacySections: AgreementSection[] = [
  {
    title: "一、我们收集的信息",
    paragraphs: [
      "为提供登录、通讯和账号管理功能，我们可能收集你主动填写的账号资料、联系人与群组信息，以及实现功能所必需的通讯内容。",
      "为保障服务安全，我们可能记录必要的设备信息、日志信息和登录状态。",
    ],
  },
  {
    title: "二、信息的使用",
    paragraphs: [
      "我们仅在本服务目的范围内使用上述信息，包括提供和优化功能、进行安全风控、处理客服请求等。",
      "我们不会将你的个人信息用于与本服务无关的场景，法律法规另有规定的除外。",
    ],
  },
  {
    title: "三、信息存储与保护",
    paragraphs: [
      "我们会采用加密传输、权限控制等技术措施保护你的信息安全，并按照法律法规要求确定保存期限。",
      "请妥善保管账号凭据，避免他人未经授权访问你的信息。",
    ],
  },
  {
    title: "四、信息共享",
    paragraphs: [
      "未经你的同意，我们不会向第三方提供你的个人信息。因法律法规要求或为保护你及他人合法权益所必需的除外。",
    ],
  },
  {
    title: "五、你的权利",
    paragraphs: [
      "你可以通过应用内提供的功能查询、更正或删除部分个人信息，也可以申请注销账号。",
      "注销账号前请确认已备份所需数据，账号注销后相关数据可能无法恢复。",
    ],
  },
  {
    title: "六、更新说明",
    paragraphs: [
      "本隐私保护指引可能随产品功能调整而更新。更新后会在页面内提示，请你在继续使用服务前阅读最新版本。",
    ],
  },
];

const sections = computed(() =>
  props.type === "privacy" ? privacySections : serviceSections
);
</script>

<style scoped lang="scss">
.agreement-content {
  color: #4a5578;
  font-size: 14px;
  line-height: 1.8;
}

.agreement-updated {
  margin: 0 0 16px;
  color: #8a93a8;
  font-size: 13px;
}

.agreement-section {
  margin-bottom: 18px;

  h3 {
    margin: 0 0 8px;
    color: #1f2740;
    font-size: 15px;
    font-weight: 600;
  }

  p {
    margin: 0 0 6px;
  }
}

.agreement-footnote {
  margin: 20px 0 0;
  padding-top: 14px;
  border-top: 1px solid rgba(74, 85, 120, 0.16);
  color: #8a93a8;
  font-size: 13px;
}
</style>
