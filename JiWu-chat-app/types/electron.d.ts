interface ElectronAPI {
  // 平台信息
  platform: string;

  // 版本信息
  versions: {
    node: string;
    chrome: string;
    electron: string;
  };

  // 窗口控制方法
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  closeWindow: () => void;
  resizeWindow: (pageName: string) => void;

  // 获取窗口状态
  getWindowState: () => Promise<string>;

  // 获取窗口最大化状态 (新增)
  getWindowMaximizeState: () => Promise<boolean>;

  // 获取应用版本号
  getAppVersion: () => Promise<string>;

  // 打开辅助窗口
  openAuxiliaryWindow: (pageName: string) => Promise<{ success: boolean; action: 'created' | 'focused'; error?: string }>;

  // 判断当前窗口是否为辅助窗口
  isAuxiliaryWindow: () => Promise<boolean>;

  // 辅助窗口跳回主窗口路由
  navigateMainWindow: (pageName: string) => Promise<{ success: boolean; error?: string }>;

  // 监听辅助窗口关闭事件（仅主窗口使用）
  onAuxiliaryWindowClosed: (callback: (pageName: string) => void) => (() => void);

  // 监听窗口状态变化
  onWindowStateChange: (callback: (state: string) => void) => void;

  // 监听窗口最大化状态变化 (新增)
  onWindowMaximizeStateChange: (callback: (isMaximized: boolean) => void) => void;

  // OAuth 第三方登录
  openOAuthWindow: (authUrl: string) => Promise<{ success: boolean; error?: string }>;
  onOAuthCallback: (callback: (data: {
    token: string | null;
    user: string | null;
    error: string | null;
    url: string;
    // QQ 绑定流程回传
    bindSuccess?: boolean;
    location?: string | null;
  }) => void) => (() => void);
  onOAuthWindowClosed: (callback: () => void) => (() => void);

  // ===== UI 设置跨窗口同步（字体大小/字体族）=====
  broadcastUiSettings: (settings: Record<string, any>) => void;
  onUiSettingsChanged: (callback: (settings: Record<string, any>) => void) => (() => void);

  // ===== 主题跨窗口同步（明暗模式/侧边栏颜色）=====
  broadcastThemeSettings: (settings: Record<string, any>) => void;
  onThemeSettingsChanged: (callback: (settings: Record<string, any>) => void) => (() => void);

  // ===== 窗口内 SPA 路由跳转指令 =====
  onNavigate: (callback: (path: string) => void) => (() => void);

  // 打开 Web 体验窗口
  openWebExperience: () => void;

  // 打开系统定位权限设置页
  openLocationSettings: () => Promise<{ success: boolean; error?: string }>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export { };