import ConfirmActionButton from "./ConfirmActionButton";
import { formatKRW } from "../../features/auction/format";

export default function AuctionWinnerPanel({ bid, paymentDueAt, onCheckout, onGiveUp }) {
  const inherited = bid.status === "INHERITED";
  const deposit = bid.amount - bid.paymentAmount;

  return (
    <div className="border border-amber-300 bg-amber-50 px-5 py-4">
      <p className="text-sm font-bold text-amber-800">
        {inherited ? "낙찰 기회가 넘어왔어요!" : "낙찰을 축하합니다!"}
      </p>
      <p className="mt-1 text-sm text-amber-700">
        {inherited
          ? "1위 입찰자가 결제하지 않아 구매할 수 있어요. 원하지 않으면 거절할 수 있습니다."
          : "기한 안에 결제하지 않으면 보증금은 환불되지 않습니다."}
      </p>

      <dl className="mt-3 space-y-1 text-sm text-amber-900">
        <div className="flex justify-between">
          <dt>{inherited ? "내 입찰가" : "낙찰가"}</dt>
          <dd className="tabular-nums">{formatKRW(bid.amount)}원</dd>
        </div>
        {deposit > 0 && (
          <div className="flex justify-between">
            <dt>낸 보증금</dt>
            <dd className="tabular-nums">-{formatKRW(deposit)}원</dd>
          </div>
        )}
        <div className="flex justify-between border-t border-amber-200 pt-1 font-bold">
          <dt>결제할 금액</dt>
          <dd className="tabular-nums">{formatKRW(bid.paymentAmount)}원</dd>
        </div>
        {paymentDueAt && (
          <div className="flex justify-between">
            <dt>결제 기한</dt>
            <dd>{new Date(paymentDueAt).toLocaleString("ko-KR")}</dd>
          </div>
        )}
      </dl>

      <button
        type="button"
        onClick={onCheckout}
        className="mt-4 h-11 w-full bg-amber-500 text-sm font-bold text-white transition hover:bg-amber-600"
      >
        주문하기
      </button>
      <ConfirmActionButton
        label={inherited ? "구매 거절" : "낙찰 포기"}
        warning={
          inherited
            ? "거절하면 경매가 유찰되고 되돌릴 수 없습니다."
            : `낙찰을 포기하면 보증금 ${formatKRW(deposit)}원은 환불되지 않습니다.`
        }
        confirmLabel={inherited ? "거절하기" : "포기하기"}
        onConfirm={onGiveUp}
      />
    </div>
  );
}
