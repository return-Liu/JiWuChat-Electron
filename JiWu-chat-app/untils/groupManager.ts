import { message } from "ant-design-vue";
import request from "./request";
import { getErrorMessage } from "./errorMessage";

/** 群聊基础信息（来自 /group-number/:num） */
export interface GroupInfo {
  id: number | string;
  name: string;
  avatar: string;
  groupNumber: string;
  memberCount?: number;
  maxMembers?: number;
  createdAt?: string;
  owner?: { nickname?: string; id?: number | string };
  rule?: string;
  isPrivate?: boolean;
  requireApproval?: boolean;
}

export type JoinGroupAction = "joined" | "applied";

export interface JoinGroupResult {
  action: JoinGroupAction;
  group: GroupInfo;
}

/**
 * 通过群号查询群聊信息。
 * 私密群同样会返回，是否允许加入由调用方判断。
 */
export const searchGroupByNumber = async (
  groupNumber: string,
): Promise<GroupInfo> => {
  const { data } = await request.get(`/group-number/${groupNumber}`);
  return data as GroupInfo;
};

/**
 * 通过群号加入群聊（统一入口，供「加入群聊」弹窗与名片分享等复用）。
 * - 私密群：不可加入
 * - 需审核：POST /group/apply
 * - 公开群：POST /group/join-public
 *
 * @param groupNumber 群号
 * @param group       已查询到的群信息（可选，避免重复请求）
 * @param options.silent 为 true 时不弹提示，由调用方自行处理
 */
export const joinGroupByNumber = async (
  groupNumber: string,
  group?: GroupInfo | null,
  options: { silent?: boolean } = {},
): Promise<JoinGroupResult> => {
  const { silent = false } = options;
  try {
    const info = group || (await searchGroupByNumber(groupNumber));

    if (info.isPrivate) {
      throw new Error("该群为私密群，无法通过搜索加入");
    }

    if (info.requireApproval) {
      await request.post("/group/apply", { groupNumber });
      if (!silent) message.success("申请已提交，等待管理员审核");
      return { action: "applied", group: info };
    }

    await request.post("/group/join-public", { groupNumber });
    if (!silent) message.success("成功加入群聊");
    return { action: "joined", group: info };
  } catch (err: any) {
    if (!silent) {
      // 本地抛出的业务提示（如私密群）直接用 message，接口错误走统一解析
      const text = err?.response
        ? getErrorMessage(err, "加入群聊失败")
        : err?.message || "加入群聊失败";
      message.error(text);
    }
    throw err;
  }
};
