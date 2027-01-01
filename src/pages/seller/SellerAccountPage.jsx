import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { ApiError } from "../../api/client";
import Button from "../../components/common/Button";
import FieldError from "../../components/common/FieldError";
import FormField from "../../components/common/FormField";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import { setAuthTokens } from "../../features/auth/authStore";
import { BANKS, maskAccountNumber, normalizeAccountNumber } from "../../features/payment/banks";
import {
  cancelAccountVerificationApi,
  confirmAccountVerificationApi,
  createAccountVerificationApi,
  resendAccountVerificationApi,
} from "../../features/seller/accountVerificationApi";
import { useSeller } from "../../features/seller/useSeller";
import { cn } from "../../utils/cn";

const CODE_LENGTH = 6;

function StepLabel({ active, children }) {
  return (
    <li aria-current={active ? "step" : undefined} className={cn(active ? "font-bold text-ink" : "text-muted")}>
      {children}
    </li>
  );
}

export default function SellerAccountPage() {
  const navigate = useNavigate();
  const { seller } = useSeller();
  const [step, setStep] = useState("account");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [verification, setVerification] = useState(null);
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const run = async (task, fallback) => {
    try {
      setSubmitting(true);
      setError("");
      await task();
    } catch (taskError) {
      setError(taskError instanceof ApiError ? taskError.message : fallback);
    } finally {
      setSubmitting(false);
    }
  };

  const applyVerification = (nextVerification) => {
    setVerification(nextVerification);
    setCode(nextVerification.verificationCode ?? "");
  };

  const handleSend = (event) => {
    event.preventDefault();
    const digits = normalizeAccountNumber(accountNumber);

    if (!bankName) {
      setError("은행을 선택해 주세요.");
      return;
    }
    if (!/^\d{6,20}$/.test(digits)) {
      setError("계좌번호를 숫자 6~20자리로 입력해 주세요.");
      return;
    }

    void run(async () => {
      applyVerification(await createAccountVerificationApi({ bankName, accountNumber: digits }));
      setStep("code");
    }, "인증번호를 보내지 못했습니다.");
  };

  const handleConfirm = (event) => {
    event.preventDefault();
    if (code.length !== CODE_LENGTH) {
      setError("인증번호 6자리를 입력해 주세요.");
      return;
    }

    void run(async () => {
      const result = await confirmAccountVerificationApi({ sessionId: verification.sessionId, code });
      // 인증을 마치면 서버가 리프레시 토큰을 새로 발급하고 이전 토큰을 무효로 만든다.
      setAuthTokens(result.auth);
      setStep("done");
    }, "인증을 마치지 못했습니다.");
  };

  const handleResend = () =>
    run(async () => {
      applyVerification(await resendAccountVerificationApi(verification.sessionId));
    }, "인증번호를 다시 보내지 못했습니다.");

  const handleRestart = () => {
    setVerification(null);
    setCode("");
    setError("");
    setStep("account");
  };

  const handleCancel = async () => {
    if (verification) {
      // 취소에 실패해도 인증은 5분 뒤 만료되고 기존 계좌는 그대로 남는다.
      await cancelAccountVerificationApi(verification.sessionId).catch(() => {});
    }
    navigate("/seller/me");
  };

  if (step === "done") {
    return (
      <section className="max-w-[520px]">
        <h1 className="mb-5 text-[22px] font-bold tracking-tight md:text-[26px]">계좌를 변경했습니다</h1>
        <p className="border-y border-line py-5 text-lg tabular-nums">
          {bankName} {maskAccountNumber(accountNumber)}
        </p>
        <Link
          to="/seller/me"
          className="mt-6 flex h-[54px] items-center justify-center rounded-xs bg-ink font-semibold text-white hover:bg-black/80"
        >
          판매자 홈으로
        </Link>
      </section>
    );
  }

  return (
    <section className="max-w-[520px]">
      <h1 className="mb-4 text-[22px] font-bold tracking-tight md:text-[26px]">정산 계좌 변경</h1>
      <ol className="mb-5 flex gap-5 text-sm">
        <StepLabel active={step === "account"}>1. 새 계좌</StepLabel>
        <StepLabel active={step === "code"}>2. 인증</StepLabel>
      </ol>

      {seller?.account ? (
        <p className="mb-6 bg-photo px-4 py-3.5 text-sm">
          인증이 끝날 때까지 지금 계좌(
          <b className="tabular-nums">
            {seller.bankName} {maskAccountNumber(seller.account)}
          </b>
          )를 그대로 사용합니다.
        </p>
      ) : null}

      {step === "account" ? (
        <form onSubmit={handleSend} className="space-y-5">
          <FormField label="은행" htmlFor="bankName">
            <Select id="bankName" value={bankName} onChange={(event) => setBankName(event.target.value)}>
              <option value="">선택해 주세요</option>
              {BANKS.map((bank) => (
                <option key={bank.code} value={bank.name}>
                  {bank.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="계좌번호" htmlFor="accountNumber">
            <Input
              id="accountNumber"
              inputMode="numeric"
              autoComplete="off"
              placeholder="숫자만 입력해 주세요"
              value={accountNumber}
              onChange={(event) => setAccountNumber(event.target.value)}
            />
          </FormField>
          <FieldError message={error} />
          <div className="flex gap-2">
            <Button variant="secondary" size="lg" onClick={handleCancel} disabled={submitting}>
              취소
            </Button>
            <Button type="submit" size="lg" className="flex-1" disabled={submitting}>
              {submitting ? "보내는 중" : "인증번호 받기"}
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleConfirm} className="space-y-5">
          <FormField
            label={`${bankName} ${maskAccountNumber(accountNumber)} 인증번호`}
            htmlFor="verificationCode"
            helpText="5분 안에 입력해 주세요. 모의 인증이라 번호가 미리 채워집니다."
          >
            <Input
              id="verificationCode"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={CODE_LENGTH}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
              className="text-xl tracking-[0.3em]"
            />
          </FormField>
          <FieldError message={error} />
          <div className="flex gap-2">
            <Button variant="secondary" size="lg" onClick={handleCancel} disabled={submitting}>
              취소
            </Button>
            <Button type="submit" size="lg" className="flex-1" disabled={submitting}>
              {submitting ? "확인 중" : "인증하고 계좌 변경"}
            </Button>
          </div>
          <div className="flex gap-5 text-sm">
            <button type="button" onClick={handleResend} disabled={submitting} className="underline underline-offset-4">
              인증번호 다시 받기
            </button>
            <button type="button" onClick={handleRestart} disabled={submitting} className="underline underline-offset-4">
              계좌 다시 입력
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
