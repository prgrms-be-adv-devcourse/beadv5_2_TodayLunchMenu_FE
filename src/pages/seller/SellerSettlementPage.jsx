import { useCallback, useEffect, useMemo, useState } from "react";

import { ApiError } from "../../api/client";
import ListMessage from "../../components/common/ListMessage";
import Notice from "../../components/common/Notice";
import PageHeader from "../../components/common/PageHeader";
import TextTabs from "../../components/common/TextTabs";
import RegisteredAccount from "../../components/seller/RegisteredAccount";
import EscrowTransactionModal from "../../components/seller/settlement/EscrowTransactionModal";
import PendingIncomeList from "../../components/seller/settlement/PendingIncomeList";
import RequestableSettlementList from "../../components/seller/settlement/RequestableSettlementList";
import SettlementHistory from "../../components/seller/settlement/SettlementHistory";
import WalletTransactionList from "../../components/seller/settlement/WalletTransactionList";
import {
  getPendingSellerIncomesApi,
  getSellerOrderEscrowTransactionsApi,
  getSellerTransactionsApi,
  getSellerWalletSummaryApi,
} from "../../features/payment/sellerPaymentApi";
import {
  getRequestableSettlementItemsApi,
  getSellerSettlementsApi,
  requestSettlementApi,
} from "../../features/settlement/settlementApi";
import { formatWon } from "../../utils/format";

const EMPTY_DATA = { wallet: null, pending: [], requestable: [], history: [], transactions: [] };
const CLOSED_ESCROW = { open: false, orderId: null, loading: false, error: "", items: [] };

const LOADERS = {
  wallet: () => getSellerWalletSummaryApi(),
  pending: async () => (await getPendingSellerIncomesApi({ page: 0, size: 50 })).items,
  requestable: () => getRequestableSettlementItemsApi(),
  history: async () => (await getSellerSettlementsApi({ page: 0, size: 20 })).items,
  transactions: async () => (await getSellerTransactionsApi({ page: 0, size: 30 })).items,
};

function findErrorMessage(error, fallback) {
  return error instanceof ApiError ? error.message : fallback;
}

function SummaryItem({ label, value, failed }) {
  return (
    <div className="border-line py-4 md:border-l md:px-5 md:first:border-l-0 md:first:pl-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-xl font-bold tracking-tight tabular-nums md:text-[25px]">
        {failed ? "-" : formatWon(value)}
      </dd>
    </div>
  );
}

export default function SellerSettlementPage() {
  const [activeTab, setActiveTab] = useState("pending");
  const [data, setData] = useState(EMPTY_DATA);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [escrow, setEscrow] = useState(CLOSED_ESCROW);

  const loadData = useCallback(async () => {
    const keys = Object.keys(LOADERS);
    const results = await Promise.allSettled(keys.map((key) => LOADERS[key]()));
    const loaded = {};
    const failed = {};

    results.forEach((loadResult, index) => {
      if (loadResult.status === "fulfilled") loaded[keys[index]] = loadResult.value;
      else failed[keys[index]] = findErrorMessage(loadResult.reason, "내역을 불러오지 못했습니다.");
    });

    setData((prev) => ({ ...prev, ...loaded }));
    setErrors(failed);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const pendingAmount = useMemo(
    () => data.pending.reduce((sum, item) => sum + item.amount, 0),
    [data.pending],
  );
  const requestableAmount = useMemo(
    () => data.requestable.reduce((sum, item) => sum + item.netAmount, 0),
    [data.requestable],
  );

  const handleToggle = (settlementItemId) =>
    setSelectedIds((prev) =>
      prev.includes(settlementItemId)
        ? prev.filter((id) => id !== settlementItemId)
        : [...prev, settlementItemId],
    );

  const handleToggleAll = () =>
    setSelectedIds((prev) =>
      prev.length === data.requestable.length
        ? []
        : data.requestable.map((item) => item.settlementItemId),
    );

  const handleRequest = async () => {
    try {
      setSubmitting(true);
      setResult(null);
      const settlement = await requestSettlementApi(selectedIds);
      const summary = `${settlement.settlementItemCount}건, ${formatWon(settlement.finalSettlementAmount)}`;
      setResult(
        settlement.settlementStatus === "FAILED"
          ? { tone: "error", text: `${summary} 정산을 접수했지만 지급하지 못했습니다. 정산 내역을 확인해 주세요.` }
          : { tone: "info", text: `${summary} 정산을 요청했습니다.` },
      );
      setSelectedIds([]);
      await loadData();
    } catch (requestError) {
      setResult({ tone: "error", text: findErrorMessage(requestError, "정산을 요청하지 못했습니다.") });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenTransactions = async (orderId) => {
    setEscrow({ ...CLOSED_ESCROW, open: true, orderId, loading: true });
    try {
      const items = await getSellerOrderEscrowTransactionsApi(orderId);
      setEscrow({ ...CLOSED_ESCROW, open: true, orderId, items });
    } catch (loadError) {
      setEscrow({
        ...CLOSED_ESCROW,
        open: true,
        orderId,
        error: findErrorMessage(loadError, "거래 내역을 불러오지 못했습니다."),
      });
    }
  };

  const tabs = [
    { value: "pending", label: `정산 대기 ${data.pending.length}` },
    { value: "requestable", label: `요청 가능 ${data.requestable.length}` },
    { value: "history", label: "정산 내역" },
    { value: "transactions", label: "지갑 내역" },
  ];

  const lists = {
    pending: <PendingIncomeList items={data.pending} onOpenTransactions={handleOpenTransactions} />,
    requestable: (
      <RequestableSettlementList
        items={data.requestable}
        selectedIds={selectedIds}
        submitting={submitting}
        onToggle={handleToggle}
        onToggleAll={handleToggleAll}
        onSubmit={handleRequest}
      />
    ),
    history: <SettlementHistory items={data.history} />,
    transactions: <WalletTransactionList items={data.transactions} />,
  };

  let list = lists[activeTab];
  if (loading) list = <ListMessage>불러오는 중입니다</ListMessage>;
  else if (errors[activeTab]) list = <Notice tone="error">{errors[activeTab]}</Notice>;

  return (
    <>
      <PageHeader title="정산" />
      <dl className="mb-9 grid grid-cols-2 border-t-2 border-b border-t-ink border-b-line md:grid-cols-3">
        <SummaryItem label="정산 대기" value={pendingAmount} failed={loading || errors.pending} />
        <SummaryItem label="지금 요청 가능" value={requestableAmount} failed={loading || errors.requestable} />
        <SummaryItem label="지갑 잔액" value={data.wallet?.balance} failed={loading || errors.wallet} />
      </dl>

      {result ? (
        <Notice tone={result.tone} className="mb-6">
          {result.text}
        </Notice>
      ) : null}

      <TextTabs label="정산 내역" tabs={tabs} value={activeTab} onChange={setActiveTab} className="mb-4" />
      {list}

      <div className="mt-11">
        <RegisteredAccount />
      </div>

      <EscrowTransactionModal {...escrow} onClose={() => setEscrow(CLOSED_ESCROW)} />
    </>
  );
}
