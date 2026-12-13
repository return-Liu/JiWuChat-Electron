/**
 * 个性装扮（壁纸）卡片 —— 布局与样式的唯一数据源。
 *
 * 组件模板、虚拟滚动计算、CSS 变量统一从这里取值，避免「JS 算一套、CSS 写一套」
 * 造成的错位；主题色也集中在此并指向全局主题变量，日/夜间模式切换无需改动组件。
 */

/** 卡片布局常量（同时驱动虚拟滚动计算与 CSS） */
export const WALLPAPER_CARD = {
  /** 卡片宽度（px） */
  width: 168,
  /** 卡片高度（px） */
  height: 104,
  /** 卡片间距（px） */
  gap: 14,
  /** 卡片圆角（px） */
  radius: 12,
  /** 虚拟滚动上下缓冲行数（移除 IntersectionObserver 后，用缓冲行承担预加载） */
  overscanRows: 2,
  /** 滚动视口高度（px），超出后容器内部滚动 */
  viewportHeight: 360,
} as const;

/**
 * 主题相关样式变量：统一引用全局主题变量（带兜底值），
 * 主题切换时只需维护这里的一处映射。
 */
export const WALLPAPER_THEME_VARS: Record<string, string> = {
  /**
   * 选中态 / 播放中的强调色（角标、加载转圈、重试按钮）
   * 日间 #6366f1 / 夜间 #6b8fa8；壁纸模式由组件传入壁纸吸色覆盖
   */
  "--wvp-accent": "var(--color-primary, #6366f1)",
  /** 悬停 / 选中外环的柔和强调色：由主色按透明度派生，不写死颜色 */
  "--wvp-accent-soft": "color-mix(in srgb, var(--color-primary, #6366f1) 55%, transparent)",
  /**
   * 卡片选中 / 悬浮边框色：
   * 日间极简白取浅色描边，夜间自动变暗黑，壁纸模式由组件传入吸色
   */
  "--wvp-select": "var(--border-color, #dce2ef)",
  /** 选中外环的柔和描边色，随边框色派生 */
  "--wvp-select-soft": "color-mix(in srgb, var(--border-color, #dce2ef) 55%, transparent)",
  /** 卡片占位底色 */
  "--wvp-surface": "var(--bg-tertiary, rgba(0, 0, 0, 0.04))",
  /** 骨架屏底色 */
  "--wvp-skeleton-bg": "var(--bg-tertiary, rgba(0, 0, 0, 0.06))",
  /** 描边 / 转圈底色 */
  "--wvp-border": "var(--border-color, rgba(0, 0, 0, 0.15))",
  /** 次要文本色（失败提示等） */
  "--wvp-text-secondary": "var(--text-secondary, #64748b)",
};

export interface WallpaperVarsOptions {
  width?: number;
  height?: number;
  gap?: number;
  radius?: number;
  viewportHeight?: number;
  /** 覆盖强调色（如壁纸模式下传入壁纸吸色）；不传则跟随主题主色 */
  accent?: string;
}

/**
 * 生成壁纸卡片的 CSS 变量集合。
 * 不传参时使用默认布局，传参可在不同场景（如大图预览）复用同一套样式。
 */
export const buildWallpaperVars = (options: WallpaperVarsOptions = {}): Record<string, string> => {
  const {
    width = WALLPAPER_CARD.width,
    height = WALLPAPER_CARD.height,
    gap = WALLPAPER_CARD.gap,
    radius = WALLPAPER_CARD.radius,
    viewportHeight = WALLPAPER_CARD.viewportHeight,
    accent,
  } = options;

  const vars: Record<string, string> = {
    "--wvp-card-width": `${width}px`,
    "--wvp-card-height": `${height}px`,
    "--wvp-card-gap": `${gap}px`,
    "--wvp-card-radius": `${radius}px`,
    "--wvp-viewport-height": `${viewportHeight}px`,
    ...WALLPAPER_THEME_VARS,
  };

  // 传入具体颜色（如壁纸吸色）时直接覆盖，柔和色同样按该颜色派生
  if (accent) {
    vars["--wvp-accent"] = accent;
    vars["--wvp-accent-soft"] = `color-mix(in srgb, ${accent} 55%, transparent)`;
    vars["--wvp-select"] = accent;
    vars["--wvp-select-soft"] = `color-mix(in srgb, ${accent} 55%, transparent)`;
  }

  return vars;
};
