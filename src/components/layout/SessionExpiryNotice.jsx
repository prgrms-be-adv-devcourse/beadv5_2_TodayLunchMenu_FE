import { useState } from "react";

import { refreshAccessToken } from "../../api/authSession";
import { useAccessTokenRemaining } from "../../features/auth/useAccessTokenRemaining";
import { pushToast } from "../../features/notification/notificationToastStore";

export default function SessionExpiryNotice({ enabled }) {
  const { formattedRemaining, isExpiringSoon } = useAccessTokenRemaining(enabled);
  const [extending, setExtending] = useState(false);

  if (!enabled || !isExpiringSoon) {
    return null;
  }

  const handleExtend = async () => {
    try {
      setExtending(true);
      await refreshAccessToken();
    } catch {
      pushToast({
        title: "로그인 시간을 연장하지 못했습니다",
        message: "다시 로그인해 주세요.",
        tone: "error",
        timeoutMs: 4000,
      });
    } finally {
      setExtending(false);
    }
  };

  return (
    <div className="fixed inset-x-4 bottom-4 z-[60] flex items-center justify-between gap-6 bg-ink px-4 py-3 text-sm text-white md:static md:gap-3 md:border md:border-current md:bg-transparent md:px-3 md:py-1.5 md:text-inherit">
      <span className="tabular-nums">{formattedRemaining} 뒤 로그아웃</span>
      <button
        type="button"
        onClick={handleExtend}
        disabled={extending}
        className="font-bold underline underline-offset-4 disabled:opacity-60"
      >
        {extending ? "연장 중" : "연장"}
      </button>
    </div>
  );
}
