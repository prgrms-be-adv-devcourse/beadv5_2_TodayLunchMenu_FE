import {
  findTransactionLabel,
  translateTransactionText,
} from "../../../features/payment/walletTransactionLabels";
import { formatDateTime, formatWon } from "../../../utils/format";
import ListMessage from "../../common/ListMessage";

export default function WalletTransactionList({ items }) {
  if (items.length === 0) {
    return <ListMessage>아직 지갑 내역이 없습니다.</ListMessage>;
  }

  return (
    <ul className="border-t border-ink">
      {items.map((item) => {
        const label = findTransactionLabel(item);
        const description = translateTransactionText(item.description);

        return (
          <li
            key={item.id || `${item.referenceId}-${item.createdAt}`}
            className="flex items-center gap-4 border-b border-line py-4"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{label}</p>
              <p className="text-sm text-muted">
                {description && description !== label ? `${description} · ` : ""}
                {formatDateTime(item.createdAt)}
              </p>
            </div>
            <p className="text-right tabular-nums">
              <strong className="block">{formatWon(item.amount)}</strong>
              <span className="text-sm text-muted">잔액 {formatWon(item.balanceAfter)}</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
