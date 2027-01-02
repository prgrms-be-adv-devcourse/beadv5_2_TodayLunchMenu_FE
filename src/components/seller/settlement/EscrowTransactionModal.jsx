import { formatDateTime, formatWon } from "../../../utils/format";
import Modal from "../../common/Modal";

const TYPE_LABELS = { HOLD: "정산 대기", RELEASE: "정산 가능", REFUND: "환불" };

export default function EscrowTransactionModal({ open, orderId, items, loading, error, onClose }) {
  const message = loading ? "불러오는 중입니다" : error || (items.length === 0 ? "거래 내역이 없습니다." : "");

  return (
    <Modal open={open} onClose={onClose} title="주문 거래 내역" description={`주문 ${orderId ?? "-"}`}>
      {message ? (
        <p className="border-y border-line py-10 text-center text-muted">{message}</p>
      ) : (
        <ol className="border-t border-ink">
          {items.map((item) => (
            <li key={item.escrowTransactionId} className="flex justify-between gap-4 border-b border-line py-3.5">
              <div>
                <p className="font-semibold">{TYPE_LABELS[item.transactionType] ?? item.transactionType}</p>
                <p className="text-sm text-muted">{formatDateTime(item.occurredAt || item.createdAt)}</p>
              </div>
              <p className="text-right tabular-nums">
                <strong className="block">{formatWon(item.amount)}</strong>
                <span className="text-sm text-muted">남은 금액 {formatWon(item.afterAmount)}</span>
              </p>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}
