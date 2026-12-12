<template>
  <component :is="tag" :id="anchorId" class="anchor-heading">
    <span class="heading-hash">#</span>
    <slot />
  </component>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    anchorId: string;
    tag?: "h1" | "h2" | "h3" | "h4";
  }>(),
  { tag: "h2" },
);
</script>

<style scoped>
.anchor-heading {
  position: relative;
  cursor: pointer;
}

.heading-hash {
  opacity: 0;
  color: #8364ff;
  margin-right: 6px;
  transition: opacity 0.2s ease;
  font-weight: 500;
  font-family: "Alimama", Helvetica, sans-serif;
  font-size: inherit;
}

.anchor-heading:hover .heading-hash {
  opacity: 1;
}

.markdown-body h1.anchor-heading {
  font-size: 28px;
  font-weight: 700;
  margin: 6px 0 16px;
  padding: 0;
  letter-spacing: 0.2px;
  color: var(--text-primary);
  font-family: "Alimama", Helvetica, sans-serif;
}

.markdown-body h2.anchor-heading {
  position: relative;
  margin: 30px 0 12px;
  padding: 0 0 0 12px;
  border: none;
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
  font-family: "Alimama", Helvetica, sans-serif;
}

.markdown-body h2.anchor-heading::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0.32em;
  width: 3px;
  height: 1em;
  border-radius: 2px;
  background: #5d33f6;
}

.markdown-body h3.anchor-heading {
  margin: 20px 0 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  font-family: "Alimama", Helvetica, sans-serif;
}
</style>
