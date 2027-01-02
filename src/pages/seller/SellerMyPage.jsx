import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";

import Notice from "../../components/common/Notice";
import DeliveryRow from "../../components/seller/delivery/DeliveryRow";
import ShipDeliveryModal from "../../components/seller/delivery/ShipDeliveryModal";
import RegisteredAccount from "../../components/seller/RegisteredAccount";
import { pushToast } from "../../features/notification/notificationToastStore";
import {
  getPendingSellerIncomesApi,
  getSellerWalletSummaryApi,
} from "../../features/payment/sellerPaymentApi";
import { getSellerDeliveriesApi } from "../../features/seller/sellerDeliveryApi";
import { getSellerReturnRequestsApi } from "../../features/seller/sellerRefundApi";
import { formatWon } from "../../utils/format";

const VISIBLE_DELIVERIES = 5;

function findPreparingDeliveries() {
  return getSellerDeliveriesApi({ status: "PREPARING", size: VISIBLE_DELIVERIES });
}

async function countPendingRefunds() {
  try {
    return (await getSellerReturnRequestsApi({ status: "RECEIVED" })).length;
  } catch (error) {
    // 반품 API는 내역이 없을 때 404를 준다.
    if (error?.status === 404) return 0;
    throw error;
  }
}

function Headline({ preparingCount, refundCount }) {
  if (preparingCount > 0) {
    return (
      <>
        송장 <span className="text-alert">{preparingCount}건</span>을
        <br />
        입력해 주세요
      </>
    );
  }
  if (refundCount > 0) {
    return (
      <>
        환불 <span className="text-alert">{refundCount}건</span>을
        <br />
        확인해 주세요
      </>
    );
  }
  return (
    <>
      지금 처리할
      <br />
      일이 없습니다
    </>
  );
}

function StatusRow({ label, value, to }) {
  return (
    <div className="flex justify-between border-b border-line py-3.5">
      <dt>
        <Link to={to} className="hover:underline hover:underline-offset-4">
          {label}
        </Link>
      </dt>
      <dd className="font-bold tabular-nums">{value}</dd>
    </div>
  );
}

export default function SellerMyPage() {
  const { refreshDeliveryCounts } = useOutletContext();
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [deliveryPage, setDeliveryPage] = useState(null);
  const [refundCount, setRefundCount] = useState(null);
  const [pendingAmount, setPendingAmount] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);
  const [shippingTarget, setShippingTarget] = useState(null);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      findPreparingDeliveries(),
      countPendingRefunds(),
      getPendingSellerIncomesApi({ page: 0, size: 100 }),
      getSellerWalletSummaryApi(),
    ]).then((results) => {
      if (cancelled) return;
      const [deliveries, refunds, incomes, wallet] = results;
      if (deliveries.status === "fulfilled") setDeliveryPage(deliveries.value);
      if (refunds.status === "fulfilled") setRefundCount(refunds.value);
      if (incomes.status === "fulfilled") {
        setPendingAmount(incomes.value.items.reduce((sum, item) => sum + item.amount, 0));
      }
      if (wallet.status === "fulfilled") setWalletBalance(wallet.value.balance);
      setHasError(results.some((result) => result.status === "rejected"));
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleShipped = async () => {
    setShippingTarget(null);
    pushToast({ title: "송장을 등록했습니다", tone: "success", timeoutMs: 3000 });
    void refreshDeliveryCounts();
    try {
      setDeliveryPage(await findPreparingDeliveries());
    } catch {
      setHasError(true);
    }
  };

  if (loading) {
    return <p className="py-24 text-center text-muted">불러오는 중입니다</p>;
  }

  return (
    <>
      <h1 className="mt-1 mb-7 text-[30px] font-extrabold leading-tight tracking-[-0.04em] md:mt-3 md:mb-9 md:text-[42px]">
        {deliveryPage ? (
          <Headline preparingCount={deliveryPage.totalElements} refundCount={refundCount ?? 0} />
        ) : (
          "판매자 홈"
        )}
      </h1>

      {hasError ? (
        <Notice tone="error" className="mb-8">
          일부 정보를 불러오지 못했습니다. 새로고침해 주세요.
        </Notice>
      ) : null}

      <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_380px] md:gap-14">
        <section className="min-w-0">
          <div className="flex items-baseline justify-between border-b border-ink pb-2.5">
            <h2 className="text-lg font-bold">송장을 입력할 주문</h2>
            <Link to="/seller/delivery" className="text-sm font-semibold underline underline-offset-4">
              배송 전체 보기
            </Link>
          </div>
          {deliveryPage?.content.length > 0 ? (
            <ul>
              {deliveryPage.content.map((delivery) => (
                <DeliveryRow key={delivery.deliveryId} delivery={delivery} onShip={setShippingTarget} />
              ))}
            </ul>
          ) : (
            <p className="border-b border-line py-14 text-center text-muted">
              {deliveryPage ? "송장을 입력할 주문이 없습니다." : "주문을 불러오지 못했습니다."}
            </p>
          )}
        </section>

        <div className="space-y-9">
          <section>
            <h2 className="border-b border-ink pb-2.5 text-lg font-bold">현황</h2>
            <dl>
              <StatusRow
                label="처리할 환불"
                value={refundCount === null ? "-" : `${refundCount}건`}
                to="/seller/refunds"
              />
              <StatusRow
                label="정산 대기 금액"
                value={pendingAmount === null ? "-" : formatWon(pendingAmount)}
                to="/seller/settlements"
              />
              <StatusRow
                label="지갑 잔액"
                value={walletBalance === null ? "-" : formatWon(walletBalance)}
                to="/withdrawals"
              />
            </dl>
          </section>
          <RegisteredAccount />
        </div>
      </div>

      {shippingTarget ? (
        <ShipDeliveryModal
          delivery={shippingTarget}
          onClose={() => setShippingTarget(null)}
          onShipped={handleShipped}
        />
      ) : null}
    </>
  );
}
