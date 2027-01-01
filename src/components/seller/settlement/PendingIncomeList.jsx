import { formatDateTime, formatWon } from "../../../utils/format";
import ListMessage from "../../common/ListMessage";

export default function PendingIncomeList({ items, onOpenTransactions }) {
  if (items.length === 0) {
    return <ListMessage>구매 확정을 기다리는 주문이 없습니다.</ListMessage>;
  }

  return (
    <ul className="border-t border-ink">
      {items.map((item) => (
        <li key={item.escrowId} className="flex items-center gap-4 border-b border-line py-4">
          <div className="min-w-0 flex-1">
            <p className="font-bold tabular-nums">{formatWon(item.amount)}</p>
            <p className="text-sm text-muted">
              주문 {String(item.orderId ?? "-").slice(0, 8)} · {formatDateTime(item.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenTransactions(item.orderId)}
            className="flex-none py-2 text-sm font-semibold underline underline-offset-4"
          >
            거래 보기
          </button>
        </li>
      ))}
    </ul>
  );
}
