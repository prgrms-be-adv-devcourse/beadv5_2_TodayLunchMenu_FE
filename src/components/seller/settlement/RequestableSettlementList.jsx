import { formatDate, formatWon } from "../../../utils/format";
import Button from "../../common/Button";
import ListMessage from "../../common/ListMessage";

export default function RequestableSettlementList({
  items,
  selectedIds,
  submitting,
  onToggle,
  onToggleAll,
  onSubmit,
}) {
  if (items.length === 0) {
    return (
      <ListMessage>
        지금 정산을 요청할 수 있는 금액이 없습니다.
        <br />
        구매가 확정되면 여기에서 요청할 수 있습니다.
      </ListMessage>
    );
  }

  const allSelected = selectedIds.length === items.length;
  const selectedAmount = items
    .filter((item) => selectedIds.includes(item.settlementItemId))
    .reduce((sum, item) => sum + item.netAmount, 0);

  return (
    <>
      <label className="flex w-fit cursor-pointer items-center gap-3 pb-3 text-[15px]">
        <input type="checkbox" checked={allSelected} onChange={onToggleAll} className="h-[18px] w-[18px] accent-ink" />
        전체 선택 ({selectedIds.length}/{items.length})
      </label>
      <ul className="border-t border-ink">
        {items.map((item) => (
          <li key={item.settlementItemId} className="border-b border-line">
            <label className="flex cursor-pointer items-center gap-4 py-4">
              <input
                type="checkbox"
                checked={selectedIds.includes(item.settlementItemId)}
                onChange={() => onToggle(item.settlementItemId)}
                className="h-[18px] w-[18px] flex-none accent-ink"
              />
              <span className="min-w-0 flex-1">
                <span className="block">주문 {String(item.orderId ?? "-").slice(0, 8)}</span>
                <span className="block text-sm tabular-nums text-muted">
                  판매 {formatWon(item.grossAmount)} · 수수료 {formatWon(item.feeAmount)} ·{" "}
                  {formatDate(item.releasedAt)}
                </span>
              </span>
              <span className="font-bold tabular-nums">{formatWon(item.netAmount)}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="sticky bottom-0 flex items-center justify-between gap-4 border-t border-ink bg-white py-4">
        <p>
          <span className="block text-sm text-muted">받을 금액</span>
          <strong className="text-xl tabular-nums">{formatWon(selectedAmount)}</strong>
        </p>
        <Button size="lg" disabled={selectedIds.length === 0 || submitting} onClick={onSubmit}>
          {submitting ? "요청 중" : "정산 요청"}
        </Button>
      </div>
    </>
  );
}
