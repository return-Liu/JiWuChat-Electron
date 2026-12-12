/**
 * 用 FFmpeg 把动态壁纸视频转码为体积更小的循环视频。
 *
 * 原理：只做缩放 / 限帧 / 压码率，不做「正放 + 倒放」拼接；
 * 播放端 <video loop> 原生循环，避免一来一回的观感与双倍体积。
 *
 * 用法：node scripts/make-seamless-loop.js
 */
const { execFileSync } = require("child_process");
const path = require("path");
const fs = require("fs");

const ffmpegPath = require("@ffmpeg-installer/ffmpeg").path;
const themeDir = path.join(__dirname, "..", "public", "theme");

// 自动扫描所有 .mp4（排除已处理的 -loop 文件）
const videos = fs.readdirSync(themeDir).filter((f) => f.endsWith(".mp4") && !f.includes("-loop"));

for (const name of videos) {
  const input = path.join(themeDir, name);
  if (!fs.existsSync(input)) {
    console.log("跳过（不存在）:", name);
    continue;
  }

  const output = path.join(themeDir, name.replace(".mp4", "-loop.mp4"));
  console.log(`\n处理: ${name}`);

  // 只转码压缩，播放端 <video loop> 原生循环
  const filter = "scale='min(1280,iw)':-2:flags=bicubic,fps=30";

  try {
    console.log("  正在处理...");
    execFileSync(
      ffmpegPath,
      [
        "-y",
        "-i",
        input,
        "-vf",
        filter,
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "23",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        output,
      ],
      { stdio: ["ignore", "ignore", "pipe"] },
    );
    const sizeMB = (fs.statSync(output).size / 1024 / 1024).toFixed(2);
    console.log(`  完成: ${path.basename(output)} (${sizeMB} MB)`);
  } catch (err) {
    console.error("  处理失败:", (err.stderr || err.message || "").toString().slice(-400));
  }
}

console.log("\n全部完成");
