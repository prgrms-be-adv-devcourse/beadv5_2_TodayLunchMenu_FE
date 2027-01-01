import { cn } from "../../../utils/cn";
import { formatDateTime, formatWon } from "../../../utils/format";
import ListMessage from "../../common/ListMessage";

const STATUS_LABELS = {
  COMPLETED: "지급 완료",
  PROCESSING: "지급 처리 중",
  FAILED: "지급 실패",
};

const FAILURE_REASONS = {
  WALLET_NOT_FOUND: "지갑을 찾지 못해 지급하지 못했습니다.",
  INVALID_PAYOUT_AMOUNT: "지급 금액이 올바르지 않습니다.",
  DUPLICATE_PAYOUT: "이미 처리된 정산입니다.",
  SETTLEMENT_NOT_FOUND: "정산 정보를 찾지 못했습니다.",
  TEMPORARY_DB_ERROR: "일시적인 오류로 지급하지 못했습니다.",
  KAFKA_PUBLISH_ERROR: "일시적인 오류로 지급하지 못했습니다.",
  INTERNAL_ERROR: "일시적인 오류로 지급하지 못했습니다.",
};

export default function SettlementHistory({ items }) {
  if (items.length === 0) {
    return <ListMessage>아직 정산 내역이 없습니다.</ListMessage>;
  }

  return (
    <ul className="border-t border-ink">
      {items.map((item) => {
        const failed = item.settlementStatus === "FAILED";

        return (
          <li key={item.settlementId} className="flex items-start gap-4 border-b border-line py-4">
            <div className="min-w-0 flex-1">
              <p className={cn("font-semibold", failed && "text-alert")}>
                {STATUS_LABELS[item.settlementStatus] ?? "지급 대기"}
              </p>
              <p className="text-sm tabular-nums text-muted">
                판매 {formatWon(item.totalSalesAmount)} · 수수료 {formatWon(item.feeAmount)}
              </p>
              <p className="text-sm text-muted">
                {item.settledAt
                  ? `${formatDateTime(item.settledAt)} 지급`
                  : `${formatDateTime(item.requestedAt)} 요청`}
              </p>
              {failed ? (
                <p className="mt-1 text-sm text-alert">
                  {FAILURE_REASONS[item.lastFailureReason] ?? item.lastFailureReason}
                </p>
              ) : null}
            </div>
            <strong className="whitespace-nowrap tabular-nums">{formatWon(item.finalSettlementAmount)}</strong>
          </li>
        );
      })}
    </ul>
  );
}
