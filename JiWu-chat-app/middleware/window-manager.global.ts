import {
    isElectron,
    shouldUseMainWindow,
    isAuxiliaryWindow,
    openAuxiliaryWindow,
    navigateMainWindow,
} from "~/untils/electronHelper";
import { message } from "ant-design-vue";
import { useWindowSessionStore } from "~/stores/windowSession";

/**
 * 窗口管理全局中间件 - 统一处理 Electron 环境下的页面打开方式与布局切换
 *
 * 两层策略（独立窗口 / 主窗口）—— 与桌面 QQ 一致，所有低频页面均以
 * 「独立窗口（自定义标题栏 + 内容）」形式打开：
 * 1. 主窗口页面(/message, /friend, /login 等): default 布局正常路由
 * 2. 轻量独立窗口页面(settings, account, editgroup 等): 独立 BrowserWindow（自定义标题栏）
 * 3. 重量独立窗口页面(file-preview, media, report, call 等): 独立 BrowserWindow
 *
 * 会话恢复：
 * 打开独立窗口前，用 windowSession store 记录主窗口快照；
 * 关闭时按快照恢复，而不是只依赖 fromPath 硬回退。
 */

export default defineNuxtRouteMiddleware(async (to, from) => {
    if (!import.meta.client || !isElectron()) {
        return;
    }

    // 每次导航都重新判断，避免 SSR 阶段缓存 false 污染所有窗口
    const currentWindowIsAuxiliary = await isAuxiliaryWindow();
    const fullPath = to.fullPath || to.path;
    const targetIsMainWindowRoute = shouldUseMainWindow(to.path);

    // 辅助窗口：低频页面正常跳转；主窗口页面必须回到主窗口
    if (currentWindowIsAuxiliary) {
        if (targetIsMainWindowRoute) {
            const success = await navigateMainWindow(fullPath);
            if (!success) {
                console.error(`从辅助窗口跳回主窗口失败: ${fullPath}`);
                message.error("返回主窗口失败，请重试", 3);
            }
            return false;
        }
        setPageLayout("auxiliary-window");
        return;
    }

    const sessionStore = useWindowSessionStore();

    // 主窗口页面：normal 路由 + default 布局，并清快照
    if (targetIsMainWindowRoute) {
        setPageLayout("default");
        sessionStore.clearSnapshot();
        return;
    }

    // 所有非主窗口页面统一走独立窗口
    if (from.path && shouldUseMainWindow(from.path)) {
        sessionStore.captureSnapshot(from.fullPath || from.path);
    }

    const auxResult = await openAuxiliaryWindow(fullPath, { dedupe: false });

    if (auxResult?.success) {
        return false;
    }

    // 打开失败时阻止在主窗口打开，避免用户看到错误页面
    console.error(`打开独立窗口失败: ${fullPath}`, auxResult?.error);
    message.error("打开独立窗口失败，请重试", 3);
    return false;
});
