import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { ApiError } from "../../api/client";
import Button from "../../components/common/Button";
import FormField from "../../components/common/FormField";
import Input from "../../components/common/Input";
import Notice from "../../components/common/Notice";
import PageContainer from "../../components/common/PageContainer";
import { setAuthTokens } from "../../features/auth/authStore";
import { useAuth } from "../../features/auth/useAuth";
import { useRequireAuth } from "../../features/auth/useRequireRole";
import {
  cancelAccountVerificationApi,
  confirmAccountVerificationApi,
  getCurrentAccountVerificationApi,
  resendAccountVerificationApi,
} from "../../features/seller/accountVerificationApi";
import {
  clearPendingSellerVerification,
  getPendingSellerVerification,
  savePendingSellerVerification,
} from "../../features/seller/accountVerificationStorage";

const CODE_LENGTH = 6;
const MAX_ATTEMPTS = 5;
const MAX_RESEND_COUNT = 3;

function createFallbackExpiresAt() {
  return new Date(Date.now() + 3 * 60 * 1000).toISOString();
}

function parseLocalDateTime(value) {
  if (!value || typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().replace(" ", "T");
  const match = normalized.match(
    /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(\.(\d+))?$/
  );

  if (!match) {
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const datePart = match[1];
  const timePart = match[2];
  const fractional = match[4] ? match[4].slice(0, 3).padEnd(3, "0") : "000";
  const parsed = new Date(`${datePart}T${timePart}.${fractional}+09:00`);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function buildVerificationModel(source) {
  if (!source?.sessionId) {
    return null;
  }

  return {
    sessionId: source.sessionId,
    status: source.status ?? "PENDING",
    bankName: source.bankName ?? "등록 계좌",
    maskedAccountNumber: source.maskedAccountNumber ?? "",
    verificationCode: source.verificationCode ?? "",
    expiresAt: source.expiresAt ?? createFallbackExpiresAt(),
    attemptCount: Number(source.attemptCount ?? 0),
    resendCount: Number(source.resendCount ?? 0),
  };
}

function mergeVerification(current, incoming) {
  if (!incoming?.sessionId) {
    return current;
  }

  return {
    ...current,
    ...incoming,
    verificationCode:
      incoming.verificationCode ?? current?.verificationCode ?? "",
    bankName: incoming.bankName ?? current?.bankName ?? "등록 계좌",
    maskedAccountNumber:
      incoming.maskedAccountNumber ?? current?.maskedAccountNumber ?? "",
  };
}

function formatRemainingTime(expiresAt) {
  const expiresAtDate = parseLocalDateTime(expiresAt);
  if (!expiresAtDate) {
    return "00:00";
  }

  const remaining = expiresAtDate.getTime() - Date.now();
  if (remaining <= 0) {
    return "00:00";
  }

  const totalSeconds = Math.floor(remaining / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");

  return `${minutes}:${seconds}`;
}

function getStatusText(status) {
  switch (status) {
    case "VERIFIED":
      return "인증 완료";
    case "FAILED":
      return "인증 실패";
    case "EXPIRED":
      return "만료됨";
    case "CANCELLED":
      return "취소됨";
    default:
      return "인증 대기";
  }
}

export default function SellerAccountVerificationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useAuth();
  // 이 페이지는 SELLER 승격 *전* 단계 — SELLER 권한을 요구하면 안 됨.
  // 로그인 여부만 체크.
  useRequireAuth();

  const initialVerification = useMemo(() => {
    const fromStorage = buildVerificationModel(getPendingSellerVerification());
    const fromRoute = buildVerificationModel(location.state);
    return mergeVerification(fromStorage, fromRoute);
  }, [location.state]);

  const [verification, setVerification] = useState(initialVerification);
  const [code, setCode] = useState(initialVerification?.verificationCode ?? "");
  const [loadingCurrent, setLoadingCurrent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [remainingTime, setRemainingTime] = useState(
    formatRemainingTime(initialVerification?.expiresAt)
  );

  const syncCurrentVerification = async () => {
    const current = await getCurrentAccountVerificationApi();

    if (!current?.sessionId) {
      clearPendingSellerVerification();
      setVerification(null);
      return null;
    }

    const nextVerification = buildVerificationModel(current);
    setVerification((prev) => mergeVerification(prev, nextVerification));
    setRemainingTime(formatRemainingTime(nextVerification?.expiresAt));

    return nextVerification;
  };

  useEffect(() => {
    if (!verification?.sessionId) {
      clearPendingSellerVerification();
      return;
    }

    savePendingSellerVerification({
      ...verification,
      verificationCode: code,
    });
  }, [code, verification]);

  useEffect(() => {
    setRemainingTime(formatRemainingTime(verification?.expiresAt));

    const timer = window.setInterval(() => {
      setRemainingTime(formatRemainingTime(verification?.expiresAt));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [verification?.expiresAt]);

  useEffect(() => {
    let mounted = true;

    async function loadCurrentVerification() {
      try {
        setLoadingCurrent(true);
        setError("");

        const current = await getCurrentAccountVerificationApi();
        if (!mounted) {
          return;
        }

        if (!current?.sessionId) {
          if (!verification?.sessionId) {
            clearPendingSellerVerification();
          }
          return;
        }

        const nextVerification = buildVerificationModel(current);
        setVerification((prev) => mergeVerification(prev, nextVerification));
        setRemainingTime(formatRemainingTime(nextVerification?.expiresAt));
      } catch (loadError) {
        if (!mounted) {
          return;
        }

        if (loadError instanceof ApiError && loadError.status === 401) {
          navigate("/login", { replace: true });
          return;
        }

        setError(
          loadError instanceof ApiError
            ? loadError.message
            : "계좌 인증 정보를 불러오는 중 오류가 발생했습니다."
        );
      } finally {
        if (mounted) {
          setLoadingCurrent(false);
        }
      }
    }

    loadCurrentVerification();

    return () => {
      mounted = false;
    };
  }, [navigate, verification?.sessionId]);

  const hasSession = Boolean(verification?.sessionId);
  const apiStatus = verification?.status ?? "PENDING";
  const isExpired = apiStatus === "EXPIRED";
  const isVerified = apiStatus === "VERIFIED";
  const isAttemptLimitExceeded = (verification?.attemptCount ?? 0) >= MAX_ATTEMPTS;
  const isResendLimitExceeded =
    (verification?.resendCount ?? 0) >= MAX_RESEND_COUNT;
  const isVerificationLocked =
    !hasSession ||
    loadingCurrent ||
    submitting ||
    resending ||
    cancelling ||
    isExpired ||
    isAttemptLimitExceeded ||
    isResendLimitExceeded;
  const isSecondaryActionDisabled = isVerificationLocked || isVerified;

  const handleCodeChange = (event) => {
    const nextCode = event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(nextCode);
    setError("");
    setNotice("");
  };

  const handleConfirm = async () => {
    if (isVerified) {
      navigate("/seller/products");
      return;
    }

    if (!verification?.sessionId) {
      setError("진행 중인 계좌 인증 세션이 없습니다.");
      return;
    }

    if (code.length !== CODE_LENGTH) {
      setError(`인증 코드는 ${CODE_LENGTH}자리 숫자로 입력해 주세요.`);
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setNotice("");

      const result = await confirmAccountVerificationApi({
        sessionId: verification.sessionId,
        code,
      });

      const promotedAuth = result?.auth;
      if (!promotedAuth?.accessToken || !promotedAuth?.refreshToken) {
        setError("판매자 권한 토큰이 응답에 포함되지 않았습니다. confirm 응답을 확인해 주세요.");
        return;
      }

      setAuthTokens({
        accessToken: promotedAuth.accessToken,
        refreshToken: promotedAuth.refreshToken,
        accessTokenExpiresIn: promotedAuth.accessTokenExpiresIn,
        refreshTokenExpiresIn: promotedAuth.refreshTokenExpiresIn,
      });

      setVerification((prev) =>
        mergeVerification(prev, {
          sessionId: result?.sessionId ?? verification.sessionId,
          status: result?.status ?? "VERIFIED",
          attemptCount: result?.attemptCount ?? prev?.attemptCount ?? 0,
        })
      );
      const refreshedUser = await refreshUser();
      if (refreshedUser?.role !== "SELLER") {
        setError("새 토큰으로 사용자 정보를 갱신했지만 판매자 권한이 반영되지 않았습니다.");
        return;
      }

      clearPendingSellerVerification();
      setNotice("계좌 인증이 완료되었습니다. 판매 기능을 바로 이용할 수 있습니다.");
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : submitError instanceof Error
            ? submitError.message
            : "계좌 인증을 완료하는 중 오류가 발생했습니다."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!verification?.sessionId) {
      setError("재전송할 계좌 인증 세션이 없습니다.");
      return;
    }

    try {
      setResending(true);
      setError("");
      setNotice("");

      const result = await resendAccountVerificationApi(verification.sessionId);
      const nextVerification = mergeVerification(verification, {
        ...result,
        bankName: verification.bankName,
      });

      setVerification(nextVerification);
      setRemainingTime(formatRemainingTime(nextVerification?.expiresAt));
      setCode(result?.verificationCode ?? "");
      await syncCurrentVerification();
      setNotice("새 인증 코드가 자동 입력되었습니다.");
    } catch (resendError) {
      setError(
        resendError instanceof ApiError
          ? resendError.message
          : "인증 코드 재전송 중 오류가 발생했습니다."
      );
    } finally {
      setResending(false);
    }
  };

  const handleCancel = async () => {
    if (!verification?.sessionId) {
      navigate("/seller/register");
      return;
    }

    try {
      setCancelling(true);
      setError("");
      setNotice("");

      await cancelAccountVerificationApi(verification.sessionId);
      clearPendingSellerVerification();
      setVerification((prev) =>
        prev
          ? {
              ...prev,
              status: "CANCELLED",
            }
          : prev
      );
      setNotice("계좌 인증 요청이 취소되었습니다.");
    } catch (cancelError) {
      setError(
        cancelError instanceof ApiError
          ? cancelError.message
          : "계좌 인증을 취소하는 중 오류가 발생했습니다."
      );
    } finally {
      setCancelling(false);
    }
  };

  return (
    <PageContainer>
      <section className="max-w-[520px]">
        <ol className="mb-5 flex gap-5 text-sm">
          <li className="text-muted">1. 계좌 등록</li>
          <li aria-current="step" className="font-bold">
            2. 계좌 인증
          </li>
        </ol>
        <h1 className="mb-6 text-[22px] font-bold tracking-tight md:text-[26px]">계좌 인증</h1>

        {error ? (
          <Notice tone="error" className="mb-5">
            {error}
          </Notice>
        ) : null}
        {notice ? <Notice className="mb-5">{notice}</Notice> : null}

        {!hasSession && !loadingCurrent ? (
          <>
            <p className="border-y border-line py-10 text-center text-muted">
              진행 중인 인증이 없습니다. 계좌를 다시 입력해 주세요.
            </p>
            <Button className="mt-6 w-full" size="lg" onClick={() => navigate("/seller/register")}>
              계좌 입력하기
            </Button>
          </>
        ) : (
          <>
            <dl className="mb-6 border-t border-ink text-[15px]">
              <div className="flex gap-4 border-b border-line py-3">
                <dt className="w-20 flex-none text-muted">계좌</dt>
                <dd className="tabular-nums">
                  {verification?.bankName} {verification?.maskedAccountNumber}
                </dd>
              </div>
              <div className="flex gap-4 border-b border-line py-3">
                <dt className="w-20 flex-none text-muted">상태</dt>
                <dd>{getStatusText(apiStatus)}</dd>
              </div>
              <div className="flex gap-4 border-b border-line py-3">
                <dt className="w-20 flex-none text-muted">남은 시간</dt>
                <dd className="tabular-nums">{remainingTime}</dd>
              </div>
            </dl>

            <FormField
              label="인증번호"
              htmlFor="verificationCode"
              helpText="모의 인증이라 번호가 미리 채워집니다."
            >
              <Input
                id="verificationCode"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={handleCodeChange}
                className="text-xl tracking-[0.3em]"
                disabled={!hasSession || cancelling || loadingCurrent}
              />
            </FormField>

            <Button size="lg" className="mt-6 w-full" onClick={handleConfirm} disabled={isVerificationLocked}>
              {submitting ? "인증 중" : isVerified ? "판매자 센터로 이동" : "계좌 인증"}
            </Button>
            <div className="mt-4 flex gap-5 text-sm">
              <button
                type="button"
                onClick={handleResend}
                disabled={isSecondaryActionDisabled}
                className="underline underline-offset-4 disabled:opacity-40"
              >
                {resending ? "보내는 중" : "인증번호 다시 받기"}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSecondaryActionDisabled}
                className="underline underline-offset-4 disabled:opacity-40"
              >
                {cancelling ? "취소 중" : "인증 취소"}
              </button>
            </div>
          </>
        )}
      </section>
    </PageContainer>
  );
}
