import { Link } from "react-router-dom";

import { maskAccountNumber } from "../../features/payment/banks";
import { useSeller } from "../../features/seller/useSeller";

function describeAccount({ seller, loading, error }) {
  if (loading) return "불러오는 중";
  if (error) return "계좌를 불러오지 못했습니다";
  if (!seller?.account) return "등록된 계좌가 없습니다";
  return `${seller.bankName} ${maskAccountNumber(seller.account)}`;
}

export default function RegisteredAccount() {
  const sellerState = useSeller();

  return (
    <section>
      <h2 className="border-b border-ink pb-2.5 text-lg font-bold">정산 계좌</h2>
      <div className="flex items-center justify-between gap-4 border-b border-line py-4">
        <div>
          <p className="tabular-nums">{describeAccount(sellerState)}</p>
          <p className="text-sm text-muted">등록된 계좌입니다</p>
        </div>
        <Link
          to="/seller/account"
          className="inline-flex h-9 flex-none items-center rounded-xs border border-field px-3.5 text-sm font-semibold hover:border-ink"
        >
          계좌 변경
        </Link>
      </div>
    </section>
  );
}
