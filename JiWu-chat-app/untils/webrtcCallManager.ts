// webrtcCallManager.ts - 改进版
/**
 * WebRTC 通话管理器 - 基于 Simple-Peer
 * 
 * 完全封装 Simple-Peer，对外不暴露任何 RTCPeerConnection 相关细节
 * 
 * 改进点：
 * 1. 类型安全 - 扩展 Simple-Peer 类型定义
 * 2. 配置外部化 - 从环境变量读取配置
 * 3. 错误处理细化 - 区分不同错误类型
 * 4. 资源管理 - 防止内存泄露
 * 5. 内容过滤 - 防止 XSS 攻击
 */
import SimplePeer from "simple-peer";
import {
  addGlobalSignalingListener,
  getSignalingService,
  sanitizeContent,
  type SignalingMessage,
} from "./signalingService";
import { message } from "ant-design-vue";
import { getTurnServers } from "../constants/call.config";

/**
 * 通话状态枚举
 * @enum {string}
 * @property {string} IDLE - 空闲状态，无通话
 * @property {string} RINGING - 振铃中，等待对方接听
 * @property {string} CONNECTING - 连接建立中
 * @property {string} CONNECTED - 已连接，通话中
 * @property {string} ENDED - 通话已结束
 */
export enum CallStatus {
  IDLE = "idle",
  RINGING = "ringing",
  CONNECTING = "connecting",
  CONNECTED = "connected",
  ENDED = "ended",
}

/**
 * 信令消息类型枚举
 * @enum {string}
 * @property {string} CALL_OFFER - 主叫方发送的 offer SDP
 * @property {string} CALL_ANSWER - 被叫方发送的 answer SDP
 * @property {string} CALL_ANSWERED - 对方已接听通知
 * @property {string} ICE_CANDIDATE - ICE 候选者
 * @property {string} END_CALL - 结束通话
 */
export enum SignalingMessageType {
  CALL_OFFER = "call_offer",
  CALL_ANSWER = "call_answer",
  CALL_ANSWERED = "call_answered",
  ICE_CANDIDATE = "ice_candidate",
  END_CALL = "end_call",
}

export type SignalPayload = Parameters<SimplePeer.Instance["signal"]>[0];

export interface OutgoingSignalMessage {
  type: SignalingMessageType;
  signal?: SignalPayload;
  callerName?: string;
}

export interface IncomingSignalMessage {
  type: SignalingMessageType;
  signal?: SignalPayload;
}

/**
 * SDP 语义（现代 WebRTC 默认 unified-plan，plan-b 已弃用）。
 * 标准 lib.dom 已移除 RTCPeerConnectionOptions / RTCConfiguration.sdpSemantics，
 * 这里自定义类型以保持配置兼容。
 */
export type SdpSemantics = "unified-plan" | "plan-b";

/**
 * 通话管理器配置选项接口
 * @interface CallManagerOptions
 * @property {string} userId - 当前用户ID
 * @property {string} contactId - 通话对象ID
 * @property {("audio"|"video")} callType - 通话类型
 * @property {RTCConfiguration} [rtcConfig] - 可选的RTC配置
 * @property {function(CallStatus): void} onStatusChange - 状态变更回调
 * @property {function(MediaStream): void} onRemoteStream - 远程流接收回调
 * @property {function(Error): void} onError - 错误处理回调
 * @property {string} [callerName] - 主叫方名称
 * @property {string} [callerAvatar] - 主叫方头像
 * @property {function(CallStats): void} [onStatsUpdate] - 统计信息更新回调
 * @property {number} [timeoutDuration] - 自定义超时时间（毫秒）
 */
export interface CallManagerOptions {
  userId: string;
  contactId: string;
  callType: "audio" | "video";
  rtcConfig?: RTCConfiguration;
  onStatusChange: (status: CallStatus) => void;
  onRemoteStream: (stream: MediaStream) => void;
  onError: (error: Error) => void;
  callerName?: string;
  callerAvatar?: string;
  onStatsUpdate?: (stats: CallStats) => void;
  timeoutDuration?: number;
}

/**
 * 通话统计信息接口
 * @interface CallStats
 * @property {number} rtt - 往返时延（毫秒）
 * @property {number} jitter - 抖动（毫秒）
 * @property {number} packetsLost - 丢包数
 * @property {number} packetsReceived - 接收包数
 * @property {number} packetsSent - 发送包数
 * @property {number} timestamp - 时间戳
 */
export interface CallStats {
  rtt: number;
  jitter: number;
  packetsLost: number;
  packetsReceived: number;
  packetsSent: number;
  timestamp: number;
}

/**
 * 扩展 Simple-Peer 类型，添加对 RTCPeerConnection 的访问
 * 用于获取底层连接对象进行高级操作
 */
interface SimplePeerWithPC extends SimplePeer.Instance {
  _pc?: RTCPeerConnection;
}

/**
 * 通话配置接口
 * @interface CallConfig
 * @property {string[]} stunServers - STUN 服务器列表
 * @property {Array<{urls: string, username?: string, credential?: string}>} turnServers - TURN 服务器列表
 * @property {number} iceCandidatePoolSize - ICE候选池大小
 * @property {RTCBundlePolicy} bundlePolicy - 捆绑策略
 * @property {RTCRtcpMuxPolicy} rtcpMuxPolicy - RTCP复用策略
 * @property {RTCPeerConnectionOptions["sdpSemantics"]} sdpSemantics - SDP语义
 * @property {RTCIceTransportPolicy} iceTransportPolicy - ICE传输策略
 * @property {number} maxQueueSize - 最大消息队列大小
 * @property {number} statsInterval - 统计信息更新间隔（毫秒）
 * @property {number} connectionTimeout - 连接超时时间（毫秒）
 */
interface CallConfig {
  stunServers: string[];
  turnServers: Array<{
    urls: string;
    username?: string;
    credential?: string;
  }>;
  iceCandidatePoolSize: number;
  bundlePolicy: RTCBundlePolicy;
  rtcpMuxPolicy: RTCRtcpMuxPolicy;
  sdpSemantics: SdpSemantics;
  iceTransportPolicy: RTCIceTransportPolicy;
  maxQueueSize: number;
  statsInterval: number;
  connectionTimeout: number;
}

/**
 * 从环境变量和本地存储加载配置
 * @returns {CallConfig} 配置对象
 * @description 支持从 .env 文件读取配置，也支持从 localStorage 读取 TURN 服务器配置
 */
const getConfig = (): CallConfig => {
  const env = import.meta.env || {};

  return {
    stunServers: (env.VITE_STUN_SERVERS || "stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302,stun:stun.qq.com:3478")
      .split(",")
      .filter(Boolean)
      .map((url: string) => url.trim()),

    turnServers: getTurnServers(),

    iceCandidatePoolSize: parseInt(env.VITE_ICE_CANDIDATE_POOL_SIZE || "10", 10),
    bundlePolicy: (env.VITE_BUNDLE_POLICY as RTCBundlePolicy) || "max-bundle",
    rtcpMuxPolicy: (env.VITE_RTCP_MUX_POLICY as RTCRtcpMuxPolicy) || "require",
    sdpSemantics: (env.VITE_SDP_SEMANTICS as SdpSemantics) || "unified-plan",
    iceTransportPolicy: (env.VITE_ICE_TRANSPORT_POLICY as RTCIceTransportPolicy) || "all",
    maxQueueSize: parseInt(env.VITE_CALL_MAX_QUEUE_SIZE || "100", 10),
    statsInterval: parseInt(env.VITE_CALL_STATS_INTERVAL || "2000", 10),
    connectionTimeout: parseInt(env.VITE_CALL_CONNECTION_TIMEOUT || "60000", 10),
  };
};

/**
 * 分类错误类型，用于生成友好的错误提示
 * @param {Error} error - 原始错误对象
 * @returns {string} 错误类型字符串
 * @description 根据错误消息内容匹配不同的错误类型
 */
const classifyError = (error: Error): string => {
  const message = error.message?.toLowerCase() || "";

  if (message.includes("permission") || message.includes("denied")) {
    return "PERMISSION_DENIED";
  }
  if (message.includes("not found") || message.includes("notfound")) {
    return "DEVICE_NOT_FOUND";
  }
  if (message.includes("connection failed") || message.includes("failed to connect")) {
    return "CONNECTION_FAILED";
  }
  if (message.includes("negotiation")) {
    return "NEGOTIATION_FAILED";
  }
  if (message.includes("timeout")) {
    return "TIMEOUT";
  }
  if (message.includes("ice failed")) {
    return "ICE_FAILED";
  }
  if (message.includes("not readable") || message.includes("notreadable")) {
    return "DEVICE_BUSY";
  }
  return "UNKNOWN";
};

/**
 * 获取用户友好的错误消息
 * @param {string} errorType - 错误类型
 * @returns {string} 友好的错误提示文本
 */
const getFriendlyErrorMessage = (errorType: string): string => {
  const errorMessages: Record<string, string> = {
    PERMISSION_DENIED: "请允许访问摄像头和麦克风权限",
    DEVICE_NOT_FOUND: "未检测到麦克风或摄像头设备",
    CONNECTION_FAILED: "P2P连接失败，可能是网络限制或防火墙阻止",
    NEGOTIATION_FAILED: "媒体协商失败，请检查设备兼容性",
    TIMEOUT: "连接超时，对方可能不在线",
    ICE_FAILED: "ICE连接失败，请检查网络环境",
    DEVICE_BUSY: "设备被其他应用占用，请关闭后重试",
    UNKNOWN: "通话连接异常，请稍后重试",
  };
  return errorMessages[errorType] || errorMessages.UNKNOWN;
};

/**
 * WebRTC 通话管理器主类
 * @class WebRTCCallManager
 * @description 封装 Simple-Peer，提供完整的通话管理功能
 */
export class WebRTCCallManager {
  private peer: SimplePeerWithPC | null = null;           // Simple-Peer 实例
  private localStream: MediaStream | null = null;         // 本地媒体流
  private screenStream: MediaStream | null = null;        // 屏幕共享流
  private signaling = getSignalingService();              // 信令服务
  private isInitiator = false;                           // 是否为主叫方
  private isSharingScreen = false;                       // 是否正在屏幕共享
  private options: CallManagerOptions;                   // 配置选项
  private statsInterval: number | null = null;           // 统计定时器
  private config: CallConfig;                            // 配置
  private isCleaningUp = false;                          // 是否正在清理
  private connectionTimeoutId: ReturnType<typeof setTimeout> | null = null; // 连接超时定时器
  private unsubscribeSignaling: (() => void) | null = null; // 信令监听注销函数
  private destroyed = false;

  /**
   * 构造函数
   * @param {CallManagerOptions} options - 配置选项
   */
  constructor(options: CallManagerOptions) {
    this.options = options;
    this.config = getConfig();
    this.setupSignalingListener();
  }

  /**
   * 获取 ICE 服务器列表
   * @returns {RTCIceServer[]} ICE 服务器数组
   * @description 合并 STUN 和 TURN 服务器配置
   */
  getIceServers(): RTCIceServer[] {
    const servers: RTCIceServer[] = [];

    // 添加 STUN 服务器
    this.config.stunServers.forEach(url => {
      servers.push({ urls: url });
    });

    // 添加 TURN 服务器
    this.config.turnServers.forEach(turn => {
      if (turn.username && turn.credential) {
        servers.push({
          urls: turn.urls,
          username: turn.username,
          credential: turn.credential,
        });
      } else {
        servers.push({ urls: turn.urls });
      }
    });

    return servers;
  }

  /**
   * 获取 RTC 配置对象
   * @returns {RTCConfiguration} RTC 配置
   * @private
   */
  private getRTCConfig(): RTCConfiguration & { sdpSemantics?: SdpSemantics } {
    const extra = this.options.rtcConfig;
    return {
      iceServers: extra?.iceServers?.length ? extra.iceServers : this.getIceServers(),
      iceCandidatePoolSize: extra?.iceCandidatePoolSize ?? this.config.iceCandidatePoolSize,
      bundlePolicy: extra?.bundlePolicy ?? this.config.bundlePolicy,
      rtcpMuxPolicy: extra?.rtcpMuxPolicy ?? this.config.rtcpMuxPolicy,
      sdpSemantics: this.config.sdpSemantics,
      iceTransportPolicy: extra?.iceTransportPolicy ?? this.config.iceTransportPolicy,
    };
  }

  /**
   * 创建本地媒体流
   * @param {MediaStream} stream - 媒体流
   * @returns {Promise<void>}
   * @description 设置本地流，通常从 getUserMedia 获取
   */
  async createLocalStream(stream: MediaStream): Promise<void> {
    this.localStream = stream;
    console.log('本地流已创建，轨道数:', stream.getTracks().length);
  }

  /**
   * 清理媒体流资源
   * @param {MediaStream | null} stream - 需要清理的媒体流
   * @private
   * @description 停止所有音视频轨道
   */
  private cleanupStream(stream: MediaStream | null): void {
    if (!stream) return;
    stream.getTracks().forEach(track => {
      try {
        track.stop();
      } catch (e) {
        // 忽略停止错误
      }
    });
  }

  /**
   * 开始通话（主叫方）
   * @returns {Promise<void>}
   * @throws {Error} 如果正在清理或本地流未初始化
   */
  /**
   * 创建 Offer 并返回 SDP（主叫方唯一入口）
   */
  async createOffer(): Promise<SignalPayload> {
    if (this.isCleaningUp || !this.localStream) {
      throw new Error("本地流未初始化或正在清理中");
    }

    this.destroyPeer();
    this.stopStatsMonitoring();

    return new Promise((resolve, reject) => {
      let settled = false;
      const timeout = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error("生成通话邀请超时"));
        }
      }, this.options.timeoutDuration || this.config.connectionTimeout);

      try {
        this.createPeer(true, (sdp: SignalPayload) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timeout);
          resolve(sdp);
        });
      } catch (error) {
        settled = true;
        window.clearTimeout(timeout);
        reject(error);
      }
    });
  }

  /**
   * 接收通话（被叫方）
   */
  async receiveCall(sdp: SignalPayload): Promise<void> {
    if (this.isCleaningUp || !this.localStream) {
      throw new Error("本地流未初始化或正在清理中");
    }

    this.destroyPeer();
    const peer = this.createPeer(false);
    peer.signal(sdp);
  }

  /**
   * 创建唯一 Peer 实例，重复调用会先销毁旧实例
   */
  private createPeer(
    initiator: boolean,
    onOffer?: (sdp: SignalPayload) => void,
  ): SimplePeerWithPC {
    const peer = new SimplePeer({
      initiator,
      stream: this.localStream!,
      trickle: true,
      config: this.getRTCConfig(),
    }) as SimplePeerWithPC;
    this.peer = peer;
    this.isInitiator = initiator;

    this.clearConnectionTimeout();
    this.connectionTimeoutId = setTimeout(() => {
      if (this.peer === peer && !peer.connected) {
        this.handlePeerError(new Error('连接超时，对方可能不在线'));
      }
    }, this.options.timeoutDuration || this.config.connectionTimeout);

    this.setupPeerEvents(peer, onOffer);
    return peer;
  }

  /**
   * 销毁当前 Peer（不触发对外 ENDED 状态）
   */
  private destroyPeer(): void {
    this.clearConnectionTimeout();
    const peer = this.peer;
    this.peer = null;
    if (peer) {
      try {
        peer.destroy();
      } catch {
        // 忽略销毁错误
      }
    }
  }

  private clearConnectionTimeout(): void {
    if (this.connectionTimeoutId) {
      clearTimeout(this.connectionTimeoutId);
      this.connectionTimeoutId = null;
    }
  }

  /**
   * 设置 Peer 事件监听
   * @private
   * @description 监听连接状态、流、信令等事件
   */
  private setupPeerEvents(
    peer: SimplePeerWithPC,
    onOffer?: (sdp: SignalPayload) => void,
  ): void {
    const isCurrent = () => this.peer === peer && !this.isCleaningUp;
    const pc = peer._pc;

    if (pc) {
      pc.addEventListener('iceconnectionstatechange', () => {
        if (!isCurrent()) return;
        if (pc.iceConnectionState === 'failed') {
          this.handlePeerError(new Error('ICE 连接失败，请检查网络环境'));
        }
      });

      pc.addEventListener('connectionstatechange', () => {
        if (!isCurrent()) return;
        if (pc.connectionState === 'connected') {
          this.clearConnectionTimeout();
        } else if (pc.connectionState === 'failed') {
          this.handlePeerError(new Error('WebRTC 连接失败'));
        }
      });
    }

    peer.on("signal", (rawData: SignalPayload) => {
      if (!isCurrent() || typeof rawData === "string") return;
      const data = rawData as SignalPayload & { type?: string };
      if (data.type === "offer" && onOffer) {
        onOffer(data);
        return;
      }
      let type = SignalingMessageType.ICE_CANDIDATE;
      if (data.type === "offer") {
        type = SignalingMessageType.CALL_OFFER;
      } else if (data.type === "answer") {
        type = SignalingMessageType.CALL_ANSWER;
      }
      this.sendSignalingMessage({ type, signal: data });
    });

    peer.on("stream", (s: MediaStream) => {
      if (isCurrent()) this.options.onRemoteStream(s);
    });

    peer.on("connect", () => {
      if (!isCurrent()) return;
      this.clearConnectionTimeout();
      this.options.onStatusChange(CallStatus.CONNECTED);
      this.startStatsMonitoring();
    });

    peer.on("close", () => {
      if (!isCurrent()) return;
      this.clearConnectionTimeout();
      this.stopStatsMonitoring();
      this.options.onStatusChange(CallStatus.ENDED);
    });

    peer.on("error", (e: Error) => {
      if (isCurrent()) this.handlePeerError(e);
    });
  }

  /**
   * 处理 Peer 错误
   * @param {any} error - 错误对象
   * @private
   * @description 分类错误并显示友好的提示信息
   */
  private handlePeerError(error: any): void {
    this.stopStatsMonitoring();

    const errorType = classifyError(error);
    const friendlyMessage = getFriendlyErrorMessage(errorType);

    this.cleanupConnection();

    message.error(friendlyMessage);
    this.options.onError(new Error(friendlyMessage));
  }

  /**
   * 设置信令监听器
   * @private
   * @description 监听来自信令服务的消息
   */
  private setupSignalingListener(): void {
    this.unsubscribeSignaling?.();
    this.unsubscribeSignaling = addGlobalSignalingListener(async (msg: SignalingMessage) => {
      if (
        String(msg.to) !== String(this.options.userId) ||
        String(msg.from) !== String(this.options.contactId)
      ) {
        return;
      }

      try {
        await this.handleSignalingMessage(msg.data);
      } catch (error) {
        const errorType = classifyError(error instanceof Error ? error : new Error(String(error)));
        const friendlyMessage = getFriendlyErrorMessage(errorType);
        message.error(friendlyMessage);
        this.options.onError(new Error(friendlyMessage));
      }
    });
  }

  /**
   * 处理信令消息
   * @param {any} data - 信令数据
   * @private
   * @description 根据消息类型处理不同的信令
   */
  private async handleSignalingMessage(data: IncomingSignalMessage): Promise<void> {
    if (!this.peer) {
      return;
    }

    if (!data || !data.type) {
      return;
    }

    const signal = data.signal;
    switch (data.type) {
      case SignalingMessageType.CALL_OFFER:
        if (!this.isInitiator && signal) {
          this.peer.signal(signal);
        }
        break;

      case SignalingMessageType.CALL_ANSWER:
        if (this.isInitiator && signal) {
          this.peer.signal(signal);
        }
        break;

      case SignalingMessageType.CALL_ANSWERED:
        break;

      case SignalingMessageType.ICE_CANDIDATE:
        try {
          if (signal) this.peer.signal(signal);
        } catch (error) {
          // ICE 候选处理失败，不中断通话
        }
        break;

      case SignalingMessageType.END_CALL:
        await this.endCall();
        break;
    }
  }

  /**
   * 发送信令消息
   * @param {any} message - 消息内容
   * @private
   * @description 对消息进行过滤和封装后发送
   */
  private sendSignalingMessage(message: OutgoingSignalMessage): void {
    try {
      const sanitizedData = {
        ...message,
        ...(message.callerName && { callerName: sanitizeContent(message.callerName) }),
      };

      const signalingMessage: SignalingMessage = {
        type: sanitizedData.type,
        from: this.options.userId,
        to: this.options.contactId,
        data: sanitizedData,
      };

      if (message.type === SignalingMessageType.CALL_OFFER) {
        if (this.options.callerName) {
          (signalingMessage as any).callerName = sanitizeContent(this.options.callerName);
        }
        if (this.options.callerAvatar) {
          (signalingMessage as any).callerAvatar = this.options.callerAvatar;
        }
        (signalingMessage as any).callType = this.options.callType;
      }

      if (message.type === SignalingMessageType.CALL_ANSWER) {
        (signalingMessage as any).callType = this.options.callType;
      }

      this.signaling.send(signalingMessage);
    } catch (error) {
      console.error('发送信令消息失败:', error);
    }
  }

  /**
   * 开始统计信息监控
   * @private
   * @description 定时获取通话质量统计信息
   */
  private startStatsMonitoring(): void {
    this.stopStatsMonitoring();

    this.statsInterval = window.setInterval(async () => {
      if (!this.peer) return;

      try {
        const stats = await this.getStats();
        if (stats) {
          this.options.onStatsUpdate?.(stats);
        }
      } catch (error) {
        // 静默处理统计错误
      }
    }, this.config.statsInterval);
  }

  /**
   * 停止统计信息监控
   * @private
   */
  private stopStatsMonitoring(): void {
    if (this.statsInterval) {
      clearInterval(this.statsInterval);
      this.statsInterval = null;
    }
  }

  /**
   * 获取通话统计信息
   * @returns {Promise<CallStats | null>} 统计信息对象
   * @description 从 RTCPeerConnection 获取网络质量数据
   */
  async getStats(): Promise<CallStats | null> {
    if (!this.peer) return null;

    try {
      const pc = this.peer._pc;
      if (!pc) return null;

      const stats = await pc.getStats();

      let rtt = 0;
      let jitter = 0;
      let packetsLost = 0;
      let packetsReceived = 0;
      let packetsSent = 0;

      stats.forEach((report: any) => {
        if (report.type === "candidate-pair" && report.state === "succeeded") {
          if (report.currentRoundTripTime) {
            rtt = Math.max(rtt, report.currentRoundTripTime * 1000);
          }
        }

        if (report.type === "inbound-rtp" && report.kind === "audio") {
          if (report.jitter) {
            jitter = Math.max(jitter, report.jitter * 1000);
          }
          if (report.packetsLost !== undefined) {
            packetsLost += report.packetsLost;
          }
          if (report.packetsReceived !== undefined) {
            packetsReceived += report.packetsReceived;
          }
        }

        if (report.type === "outbound-rtp" && report.kind === "audio") {
          if (report.packetsSent !== undefined) {
            packetsSent += report.packetsSent;
          }
        }
      });

      return {
        rtt: Math.round(rtt),
        jitter: Math.round(jitter),
        packetsLost,
        packetsReceived,
        packetsSent,
        timestamp: Date.now(),
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * 获取当前延迟
   * @returns {Promise<number>} 延迟值（毫秒）
   * @description RTT + Jitter/2 的估算值
   */
  async getCurrentLatency(): Promise<number> {
    const stats = await this.getStats();
    if (!stats) return 0;
    return stats.rtt + stats.jitter / 2;
  }

  /**
   * 添加媒体轨道
   * @param {MediaStreamTrack} track - 媒体轨道
   * @returns {Promise<void>}
   * @description 向通话添加新的媒体轨道（如屏幕共享）
   */
  async addTrack(track: MediaStreamTrack): Promise<void> {
    if (!this.peer || !this.localStream) {
      console.warn("通话未建立，无法添加媒体轨道");
      return;
    }

    try {
      this.peer.addTrack(track, this.localStream);
    } catch (error) {
      console.error("添加媒体轨道失败:", error);
    }
  }

  /**
   * 移除媒体轨道
   * @param {MediaStreamTrack} track - 媒体轨道
   * @returns {Promise<void>}
   */
  async removeTrack(track: MediaStreamTrack): Promise<void> {
    if (!this.peer) {
      console.warn("通话未建立，无法移除媒体轨道");
      return;
    }

    try {
      track.enabled = false;
    } catch (error) {
      console.error("移除媒体轨道失败:", error);
    }
  }

  /**
   * 切换音频静音状态
   * @param {boolean} mute - true 为静音，false 为取消静音
   * @returns {Promise<void>}
   */
  async toggleAudio(mute: boolean): Promise<void> {
    if (!this.localStream) {
      throw new Error("本地流不存在");
    }

    const audioTrack = this.localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !mute;
    } else {
      console.warn("未检测到音频设备");
    }
  }

  /**
   * 切换视频开关状态
   * @param {boolean} off - true 为关闭视频，false 为开启视频
   * @returns {Promise<void>}
   */
  async toggleVideo(off: boolean): Promise<void> {
    if (!this.localStream) {
      throw new Error("本地流不存在");
    }

    const videoTrack = this.localStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !off;
    } else {
      console.warn("未检测到视频设备");
    }
  }

  /**
   * 替换视频轨道
   * @param {MediaStreamTrack | null} newTrack - 新的视频轨道
   * @description 支持切换摄像头或切换到屏幕共享
   */
  replaceVideoTrack(newTrack: MediaStreamTrack | null): void {
    this.replaceTrackOfKind("video", newTrack);
  }

  /**
   * 替换音频轨道
   * @param {MediaStreamTrack | null} newTrack - 新的音频轨道
   */
  replaceAudioTrack(newTrack: MediaStreamTrack | null): void {
    this.replaceTrackOfKind("audio", newTrack);
  }

  /**
   * 统一轨道替换：先切换 Sender，再停止旧轨道，避免回退路径操作已停止轨道
   */
  private replaceTrackOfKind(kind: "audio" | "video", newTrack: MediaStreamTrack | null): void {
    if (!this.peer || !this.localStream) {
      console.warn(`通话未建立，无法切换${kind === "video" ? "视频" : "音频"}`);
      return;
    }

    const localStream = this.localStream;
    const oldTrack = kind === "video"
      ? localStream.getVideoTracks()[0]
      : localStream.getAudioTracks()[0];
    const sender = this.peer._pc?.getSenders?.().find(
      (s: RTCRtpSender) => s.track?.kind === kind,
    );

    if (sender) {
      void sender.replaceTrack(newTrack).catch((error) => {
        console.error(`切换${kind}轨道失败:`, error);
      });
    } else if (newTrack) {
      this.peer.addTrack(newTrack, localStream);
    } else if (oldTrack) {
      this.peer.removeTrack(oldTrack, localStream);
    }

    if (oldTrack) {
      localStream.removeTrack(oldTrack);
      oldTrack.stop();
    }
    if (newTrack && !localStream.getTracks().includes(newTrack)) {
      localStream.addTrack(newTrack);
    }
  }

  /**
   * 获取本地媒体流
   * @returns {MediaStream | null} 本地流对象
   */
  getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  /**
   * 开始屏幕共享
   * @returns {Promise<MediaStream>} 屏幕共享流
   * @throws {Error} 如果已在共享中或用户取消选择
   */
  async startScreenShare(): Promise<MediaStream> {
    if (this.isSharingScreen) {
      throw new Error("已在屏幕共享中");
    }

    try {
      this.screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      this.isSharingScreen = true;

      if (this.peer && this.screenStream) {
        this.screenStream.getTracks().forEach((track) => {
          this.peer?.addTrack(track, this.screenStream!);
        });
      }

      this.screenStream.getVideoTracks()[0]?.addEventListener("ended", () => {
        this.stopScreenShare();
      });

      console.log("屏幕共享已开始");
      return this.screenStream;
    } catch (error: any) {
      if (error.name === "AbortError" || error.message?.includes("abort")) {
        throw error;
      }
      console.error("屏幕共享失败:", error);
      throw new Error(error.message || "屏幕共享失败");
    }
  }

  /**
   * 停止屏幕共享
   * @returns {Promise<void>}
   */
  async stopScreenShare(): Promise<void> {
    if (!this.isSharingScreen || !this.screenStream) {
      return;
    }

    try {
      const screenStream = this.screenStream;
      const pc = this.peer?._pc;
      screenStream.getTracks().forEach((track) => {
        const sender = pc
          ?.getSenders?.()
          .find((s: RTCRtpSender) => s.track?.id === track.id);
        if (sender) {
          void sender.replaceTrack(null).catch(() => undefined);
        } else {
          try {
            this.peer?.removeTrack(track, screenStream);
          } catch {
            // 忽略移除失败
          }
        }
        track.stop();
      });

      this.screenStream = null;
      this.isSharingScreen = false;
    } catch (error) {
      console.error("停止屏幕共享失败:", error);
    }
  }

  /**
   * 清理连接资源
   * @private
   * @description 释放所有资源，包括媒体流、Peer连接、定时器等
   */
  private cleanupConnection(): void {
    if (this.isCleaningUp) return;
    this.isCleaningUp = true;

    try {
      this.unsubscribeSignaling?.();
      this.unsubscribeSignaling = null;
      this.destroyPeer();
      this.stopStatsMonitoring();

      this.cleanupStream(this.localStream);
      this.localStream = null;

      this.cleanupStream(this.screenStream);
      this.screenStream = null;
      this.isSharingScreen = false;

      this.options.onStatusChange(CallStatus.ENDED);
    } finally {
      this.isCleaningUp = false;
    }
  }

  /**
   * 结束通话
   * @returns {void}
   * @description 发送结束信令并清理所有资源
   */
  endCall(): void {
    try {
      try {
        this.sendSignalingMessage({
          type: SignalingMessageType.END_CALL,
        });
      } catch (e) {
        // 忽略发送失败
      }

      this.cleanupConnection();
    } catch (error) {
      console.error("结束通话时发生错误:", error);
      this.isCleaningUp = false;
      this.cleanupConnection();
    }
  }

  /**
   * 销毁管理器
   * @returns {void}
   * @description 彻底清理所有资源
   */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.endCall();
  }
}

export default WebRTCCallManager;