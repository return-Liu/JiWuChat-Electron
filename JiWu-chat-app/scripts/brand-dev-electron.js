/**
 * 开发阶段品牌化 Electron 可执行文件。
 *
 * 背景：Windows 任务栏「右键菜单」头部显示的是「进程 exe 的身份」
 * （exe 的版本信息 + 内嵌图标），与窗口图标无关。开发时直接跑
 * node_modules/electron 的 electron.exe，所以显示 “Electron + 默认图标”。
 *
 * 做法：把 electron.exe 复制为 jiwuchat-dev.exe，用 rcedit 写入：
 *   - 自定义图标 build/icon/logo.ico
 *   - 版本信息 ProductName / FileDescription = 极物聊天
 * 之后 dev 用 jiwuchat-dev.exe 启动，任务栏右键即显示「极物聊天 + JW」。
 *
 * 仅 Windows 需要；其它平台直接跳过。rcedit 由 electron-builder 的
 * winCodeSign 缓存提供（首次可先跑一次 electron:pack/build 生成缓存）。
 */
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

// 品牌化后的 exe 文件名（放在 electron dist 目录内，ASCII 命名避免命令行引用问题）
const BRANDED_NAME = "jiwuchat-dev.exe";

// 写入 exe 的版本信息（决定任务栏右键菜单显示的名称）
const VERSION_INFO = {
  CompanyName: "JiWuChat",
  ProductName: "极物聊天",
  FileDescription: "极物聊天",
  LegalCopyright: "Copyright © 2026 JiWuChat",
};

/**
 * 定位 electron-builder 缓存中的 rcedit 可执行文件。
 * @returns {string|null}
 */
function findRcedit() {
  const cacheRoot = path.join(
    process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || "", "AppData", "Local"),
    "electron-builder",
    "Cache",
    "winCodeSign",
  );
  if (!fs.existsSync(cacheRoot)) return null;

  const candidates = [];
  for (const dir of fs.readdirSync(cacheRoot)) {
    const full = path.join(cacheRoot, dir);
    try {
      if (!fs.statSync(full).isDirectory()) continue;
    } catch {
      continue;
    }
    for (const name of ["rcedit-x64.exe", "rcedit-ia32.exe", "rcedit.exe"]) {
      const p = path.join(full, name);
      if (fs.existsSync(p)) candidates.push(p);
    }
  }
  return candidates[0] || null;
}

function main() {
  if (process.platform !== "win32") {
    console.log("[brand:dev] 非 Windows 平台，跳过品牌化");
    return;
  }

  // require("electron") 在 Node 环境下返回 electron 可执行文件的绝对路径
  let electronPath;
  try {
    electronPath = require("electron");
  } catch (err) {
    console.warn("[brand:dev] 无法解析 electron 路径，跳过：", err.message);
    return;
  }
  if (typeof electronPath !== "string" || !fs.existsSync(electronPath)) {
    console.warn("[brand:dev] 未找到 electron 可执行文件，跳过");
    return;
  }

  const distDir = path.dirname(electronPath);
  const brandedPath = path.join(distDir, BRANDED_NAME);
  const iconPath = path.resolve(__dirname, "..", "build", "icon", "logo.ico");

  // 复制二进制：仅在缺失或与源体积不一致（electron 升级）时才复制，
  // 避免每次 dev 启动都重拷 ~170MB；若同名文件正在运行会 EBUSY，沿用已有文件。
  const needCopy =
    !fs.existsSync(brandedPath)
    || fs.statSync(brandedPath).size !== fs.statSync(electronPath).size;
  if (needCopy) {
    try {
      fs.copyFileSync(electronPath, brandedPath);
    } catch (err) {
      if (fs.existsSync(brandedPath)) {
        console.warn(`[brand:dev] 复制被占用（${err.code}），沿用已有品牌 exe`);
      } else {
        console.error("[brand:dev] 复制 electron 可执行文件失败：", err.message);
        return;
      }
    }
  }

  const rcedit = findRcedit();
  if (!rcedit) {
    console.warn(
      "[brand:dev] 未找到 rcedit（先执行一次 `pnpm electron:pack` 生成缓存），"
        + "已生成未品牌化的副本，任务栏仍会显示 Electron",
    );
    console.log(`[brand:dev] 输出：${brandedPath}`);
    return;
  }

  const args = [brandedPath];
  for (const [key, value] of Object.entries(VERSION_INFO)) {
    args.push(`--set-version-string`, key, value);
  }
  if (fs.existsSync(iconPath)) {
    args.push("--set-icon", iconPath);
  } else {
    console.warn(`[brand:dev] 未找到图标：${iconPath}`);
  }

  try {
    execFileSync(rcedit, args, { stdio: "inherit" });
    console.log(`[brand:dev] 已品牌化：${brandedPath}`);
  } catch (err) {
    console.warn("[brand:dev] rcedit 写入失败：", err.message);
  }
}

main();
