<template>
  <div class="about-banner">
    <div class="banner-content">
      <img src="../../public/jiwuchat-elctron.png" alt="极物聊天" class="banner-logo" />
      <span class="banner-title">极物聊天</span>
      <p class="banner-subtitle">基于 Electron + Nuxt3 的轻量级跨平台即时通讯应用</p>
    </div>
  </div>
</template>

<style scoped>
.about-banner {
  display: flex;
  justify-content: center;
  padding: 28px 20px;
  margin-bottom: 28px;
  border: 1px solid var(--border-color);
  border-radius: 18px;
  background: linear-gradient(135deg, rgba(93, 51, 246, 0.08), rgba(93, 51, 246, 0.01));
}

.banner-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.banner-logo {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  object-fit: contain;
}

.banner-title {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.3px;
  color: var(--text-primary);
  font-family: "Alimama", Helvetica, sans-serif;
}

.banner-subtitle {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--text-secondary);
  font-weight: 500;
  font-family: "Alimama", Helvetica, sans-serif;
}
</style>
