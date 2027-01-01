import { useCallback, useEffect, useMemo, useState } from "react";

import { ApiError } from "../../api/client";
import Button from "../../components/common/Button";
import Modal from "../../components/common/Modal";
import FieldError from "../../components/common/FieldError";
import ListMessage from "../../components/common/ListMessage";
import Notice from "../../components/common/Notice";
import PageHeader from "../../components/common/PageHeader";
import TextTabs from "../../components/common/TextTabs";
import { pushToast } from "../../features/notification/notificationToastStore";
import { useAuth } from "../../features/auth/useAuth";
import {
  getSellerReturnRequestsApi,
  inspectReturnRequestApi,
} from "../../features/seller/sellerRefundApi";
import { cn } from "../../utils/cn";
import { formatDateTime, formatWon } from "../../utils/format";

const STATUS_LABELS = {
  RECEIVED: "검수 대기",
  PENDING: "수령 대기",
  SHIPPED: "배송 중",
  DELIVERED: "수령 완료",
  REFUND_PROCESSING: "환불 처리 중",
  COMPLETED: "환불 완료",
  CONFIRMED: "검수 완료",
  REFUNDED: "환불 완료",
  FAILED: "거절",
  REJECTED: "거절",
};

const EMPTY_MESSAGES = {
  RECEIVED: "처리할 반품이 없습니다.",
  REFUND_PROCESSING: "환불 처리 중인 반품이 없습니다.",
  COMPLETED: "완료된 반품이 없습니다.",
  FAILED: "거절한 반품이 없습니다.",
};

const TABS = [
  { value: "RECEIVED", label: "처리 대기" },
  { value: "REFUND_PROCESSING", label: "처리 중" },
  { value: "COMPLETED", label: "완료" },
  { value: "FAILED", label: "거절" },
];

function getErrorMessage(error, fallback) {
  return error instanceof ApiError ? error.message : fallback;
}

function calcTotal(items) {
  if (!Array.isArray(items)) return 0;
  return items.reduce((sum, item) => sum + Number(item.price ?? 0) * Number(item.quantity ?? 0), 0);
}

function DetailRow({ label, children }) {
  return (
    <div className="flex gap-4 py-1 text-[15px]">
      <dt className="w-20 flex-none text-muted">{label}</dt>
      <dd className="min-w-0 whitespace-pre-line break-words">{children}</dd>
    </div>
  );
}

function RefundCard({ refund, onInspect }) {
  const canInspect = ["RECEIVED", "DELIVERED", "PENDING"].includes(refund.status);
  const isCompleted = refund.status === "COMPLETED";
  const isRejected = refund.status === "FAILED" || refund.status === "REJECTED";
  const refundAmount = isCompleted && refund.refundedAmount != null ? refund.refundedAmount : calcTotal(refund.items);

  return (
    <li className="flex flex-col gap-4 border-b border-line py-5 md:flex-row md:items-start md:gap-8">
      <div className="min-w-0 flex-1">
        {refund.items.map((item) => (
          <p key={item.orderItemId} className="font-semibold">
            {item.productName} {item.quantity}개
          </p>
        ))}
        <dl className="mt-2">
          <DetailRow label="구매자">{refund.buyerName}</DetailRow>
          {refund.reason ? <DetailRow label="반품 사유">{refund.reason}</DetailRow> : null}
          <DetailRow label="신청일">{formatDateTime(refund.createdAt)}</DetailRow>
          {refund.processedAt ? <DetailRow label="처리일">{formatDateTime(refund.processedAt)}</DetailRow> : null}
          {isCompleted && refund.responsibilityType ? (
            <DetailRow label="귀책">{refund.responsibilityType === "BUYER" ? "구매자" : "판매자"}</DetailRow>
          ) : null}
          {isRejected && refund.rejectReason ? <DetailRow label="거절 사유">{refund.rejectReason}</DetailRow> : null}
        </dl>
      </div>
      <div className="flex items-center justify-between gap-5 md:flex-col md:items-end md:gap-3">
        <p className="md:text-right">
          <span className="block text-sm text-muted">{STATUS_LABELS[refund.status] ?? refund.status}</span>
          <strong className="text-lg tabular-nums">{formatWon(refundAmount)}</strong>
        </p>
        {canInspect ? (
          <Button size="sm" onClick={() => onInspect(refund)}>
            검수하기
          </Button>
        ) : null}
      </div>
    </li>
  );
}

function ChoiceButton({ selected, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "h-12 rounded-xs border text-[15px] font-semibold",
        selected ? "border-ink bg-ink text-white" : "border-field hover:border-ink",
      )}
    >
      {children}
    </button>
  );
}

const TEXTAREA_CLASS =
  "w-full resize-none rounded-xs border border-field p-3 text-base focus:border-ink focus:outline-1 focus:-outline-offset-1 focus:outline-ink";

function InspectionModal({ refund, onClose, onSubmit, submitting }) {
  const [result, setResult] = useState("APPROVED");
  const [responsibility, setResponsibility] = useState("BUYER");
  const [rejectReason, setRejectReason] = useState("");
  const [error, setError] = useState("");

  const totalPrice = useMemo(() => calcTotal(refund?.items), [refund]);

  function handleSubmit() {
    if (result === "REJECTED" && !rejectReason.trim()) {
      setError("거절 사유를 입력해 주세요.");
      return;
    }
    setError("");
    onSubmit({ result, responsibility, rejectReason: rejectReason.trim(), totalPrice });
  }

  return (
    <Modal open onClose={submitting ? undefined : onClose} title="반품 검수">
      <div className="space-y-5">
        <div className="border-y border-line py-3">
          {refund.items.map((item) => (
            <p key={item.orderItemId} className="flex justify-between gap-4 font-semibold">
              <span>
                {item.productName} {item.quantity}개
              </span>
              <span className="tabular-nums">{formatWon(item.price * item.quantity)}</span>
            </p>
          ))}
          {refund.reason ? <p className="mt-1 whitespace-pre-line text-sm text-muted">{refund.reason}</p> : null}
        </div>

        <fieldset>
          <legend className="mb-2 font-semibold">검수 결과</legend>
          <div className="grid grid-cols-2 gap-2">
            <ChoiceButton selected={result === "APPROVED"} onClick={() => setResult("APPROVED")}>
              승인
            </ChoiceButton>
            <ChoiceButton selected={result === "REJECTED"} onClick={() => setResult("REJECTED")}>
              거절
            </ChoiceButton>
          </div>
        </fieldset>

        {result === "APPROVED" ? (
          <>
            <fieldset>
              <legend className="mb-2 font-semibold">귀책</legend>
              <div className="grid grid-cols-2 gap-2">
                <ChoiceButton selected={responsibility === "BUYER"} onClick={() => setResponsibility("BUYER")}>
                  구매자
                </ChoiceButton>
                <ChoiceButton selected={responsibility === "SELLER"} onClick={() => setResponsibility("SELLER")}>
                  판매자
                </ChoiceButton>
              </div>
              <p className="mt-2 text-sm text-muted">귀책과 관계없이 상품 금액 전액이 환불됩니다.</p>
            </fieldset>
            <p className="flex justify-between border-t border-ink pt-4 font-bold">
              <span>환불 금액</span>
              <span className="tabular-nums">{formatWon(totalPrice)}</span>
            </p>
          </>
        ) : (
          <div>
            <label htmlFor="rejectReason" className="mb-2 block font-semibold">
              거절 사유
            </label>
            <textarea
              id="rejectReason"
              value={rejectReason}
              onChange={(event) => {
                setRejectReason(event.target.value);
                setError("");
              }}
              rows={3}
              className={TEXTAREA_CLASS}
            />
            <p className="mt-1 text-sm text-muted">구매자에게 그대로 전달됩니다.</p>
          </div>
        )}

        <FieldError message={error} />

        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={submitting}>
            취소
          </Button>
          <Button className="flex-1" onClick={handleSubmit} disabled={submitting}>
            {submitting ? "처리 중" : result === "REJECTED" ? "반품 거절" : "환불 승인"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default function SellerRefundManagementPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("RECEIVED");
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedRefund, setSelectedRefund] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchRefundList = useCallback(async () => {
    if (!user?.memberId) return;

    try {
      setLoading(true);
      setError(null);
      const data = await getSellerReturnRequestsApi({ status: activeTab });
      setRefunds(Array.isArray(data) ? data : []);
    } catch (err) {
      // 404는 "내역 없음"의 정상 케이스로 간주
      if (err instanceof ApiError && err.status === 404) {
        setRefunds([]);
        return;
      }
      console.error("Failed to fetch refunds:", err);
      setError(getErrorMessage(err, "반품 목록을 불러올 수 없습니다."));
      setRefunds([]);
    } finally {
      setLoading(false);
    }
  }, [user?.memberId, activeTab]);

  useEffect(() => {
    void fetchRefundList();
  }, [fetchRefundList]);

  function handleInspect(refund) {
    setSelectedRefund(refund);
  }

  async function handleSubmit({ result, responsibility, rejectReason, totalPrice }) {
    if (!selectedRefund) return;
    if (!selectedRefund.returnRequestId) {
      pushToast({
        title: "반품 요청 정보를 찾을 수 없습니다",
        tone: "error",
        timeoutMs: 4000,
      });
      return;
    }
    try {
      setSubmitting(true);
      const isPass = result === "APPROVED";
      const payload = {
        inspectionResult: isPass ? "PASS" : "FAIL",
        responsibilityType: isPass ? responsibility : null,
        rejectReason: isPass ? null : rejectReason,
      };

      await inspectReturnRequestApi(selectedRefund.returnRequestId, payload);

      pushToast({
        title: isPass ? "환불 승인이 완료되었습니다" : "반품이 거절되었습니다",
        message: isPass ? `환불 예정 금액 ${formatWon(totalPrice)}` : "구매자에게 거절 사유가 전달됩니다.",
        tone: isPass ? "success" : "info",
        timeoutMs: 4000,
      });

      setSelectedRefund(null);
      await fetchRefundList();
    } catch (err) {
      console.error("Failed to submit refund inspection:", err);
      pushToast({
        title: "처리에 실패했습니다",
        message: getErrorMessage(err, "잠시 후 다시 시도해 주세요."),
        tone: "error",
        timeoutMs: 4000,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader title="환불" />
      <TextTabs label="환불 상태" tabs={TABS} value={activeTab} onChange={setActiveTab} className="mb-4" />

      {error ? (
        <Notice tone="error">
          {error}{" "}
          <button type="button" onClick={fetchRefundList} className="font-bold underline underline-offset-4">
            다시 시도
          </button>
        </Notice>
      ) : null}
      {!error && loading ? <ListMessage>불러오는 중입니다</ListMessage> : null}
      {!error && !loading && refunds.length === 0 ? <ListMessage>{EMPTY_MESSAGES[activeTab]}</ListMessage> : null}
      {!error && !loading && refunds.length > 0 ? (
        <ul className="border-t border-ink">
          {refunds.map((refund) => (
            <RefundCard key={refund.returnRequestId || refund.orderId} refund={refund} onInspect={handleInspect} />
          ))}
        </ul>
      ) : null}

      {selectedRefund && (
        <InspectionModal
          refund={selectedRefund}
          onClose={() => setSelectedRefund(null)}
          onSubmit={handleSubmit}
          submitting={submitting}
        />
      )}
    </>
  );
}
