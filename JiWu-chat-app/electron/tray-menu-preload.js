const { contextBridge, ipcRenderer } = require("electron");

/**
 * 托盘右键菜单（自绘窗口）的桥接层。
 * 页面里只暴露两个方法，避免把整个 ipcRenderer 暴露给渲染进程。
 */
contextBridge.exposeInMainWorld("trayMenu", {
  /** 执行菜单动作：reload / quit */
  action: (name) => ipcRenderer.send("tray-menu-action", name),
  /** 关闭菜单窗口 */
  close: () => ipcRenderer.send("tray-menu-close"),
});
