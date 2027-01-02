import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";

import { ApiError } from "../../api/client";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import ListMessage from "../../components/common/ListMessage";
import Modal from "../../components/common/Modal";
import Notice from "../../components/common/Notice";
import PageHeader from "../../components/common/PageHeader";
import Select from "../../components/common/Select";
import TextTabs from "../../components/common/TextTabs";
import DeliveryRow from "../../components/seller/delivery/DeliveryRow";
import ShipDeliveryModal from "../../components/seller/delivery/ShipDeliveryModal";
import { pushToast } from "../../features/notification/notificationToastStore";
import { COURIERS } from "../../features/seller/couriers";
import { getSellerDeliveriesApi } from "../../features/seller/sellerDeliveryApi";
import { cn } from "../../utils/cn";
import { formatDateTime } from "../../utils/format";

const EMPTY_SEARCH = {
  orderNumber: "",
  receiver: "",
  productName: "",
  courierName: "ALL",
  dateFrom: "",
  dateTo: "",
};
const FIRST_QUERY = { ...EMPTY_SEARCH, status: "ALL", page: 0 };

function DetailRow({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex gap-4 border-b border-line py-2.5 text-[15px]">
      <dt className="w-20 flex-none text-muted">{label}</dt>
      <dd className="min-w-0 break-words">{value}</dd>
    </div>
  );
}

function DeliveryDetailModal({ delivery, onClose, onShip }) {
  const address = [delivery.zipCode, delivery.address, delivery.addressDetail].filter(Boolean).join(" ");

  return (
    <Modal open onClose={onClose} title={delivery.productName}>
      <dl className="border-t border-ink">
        <DetailRow label="주문번호" value={delivery.orderNumber || delivery.orderId} />
        <DetailRow label="수량" value={`${delivery.quantity}개`} />
        <DetailRow label="받는 사람" value={delivery.receiver} />
        <DetailRow label="연락처" value={delivery.receiverPhone} />
        <DetailRow label="주소" value={address} />
        <DetailRow label="택배사" value={delivery.courierName} />
        <DetailRow label="송장번호" value={delivery.invoiceNumber} />
        <DetailRow label="발송일" value={delivery.shippedAt && formatDateTime(delivery.shippedAt)} />
        <DetailRow label="완료일" value={delivery.deliveredAt && formatDateTime(delivery.deliveredAt)} />
      </dl>
      <div className="mt-5 flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose}>
          닫기
        </Button>
        {delivery.status === "PREPARING" ? (
          <Button className="flex-1" onClick={() => onShip(delivery)}>
            송장 입력
          </Button>
        ) : null}
      </div>
    </Modal>
  );
}

function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="페이지" className="mt-8 flex flex-wrap items-center justify-center gap-1">
      {Array.from({ length: totalPages }, (_, index) => (
        <button
          key={index}
          type="button"
          aria-current={index === page ? "page" : undefined}
          onClick={() => onChange(index)}
          className={cn(
            "h-10 min-w-10 px-2 text-[15px] tabular-nums",
            index === page ? "font-bold underline underline-offset-8" : "text-muted hover:text-ink",
          )}
        >
          {index + 1}
        </button>
      ))}
    </nav>
  );
}

export default function SellerDeliveryPage() {
  const { deliveryCounts, refreshDeliveryCounts } = useOutletContext();
  const [query, setQuery] = useState(FIRST_QUERY);
  const [draft, setDraft] = useState(EMPTY_SEARCH);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [openedDelivery, setOpenedDelivery] = useState(null);
  const [shippingTarget, setShippingTarget] = useState(null);

  useEffect(() => {
    let cancelled = false;

    getSellerDeliveriesApi(query)
      .then((page) => {
        if (cancelled) return;
        setResult(page);
        setError("");
      })
      .catch((loadError) => {
        if (cancelled) return;
        setError(loadError instanceof ApiError ? loadError.message : "배송 목록을 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  const tabs = [
    { value: "ALL", label: "전체" },
    { value: "PREPARING", label: `송장 입력 대기 ${deliveryCounts.preparing}` },
    { value: "SHIPPED", label: `배송 중 ${deliveryCounts.shipped}` },
    { value: "DELIVERED", label: `배송 완료 ${deliveryCounts.delivered}` },
  ];

  const changeDraft = (field) => (event) =>
    setDraft((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSearch = (event) => {
    event.preventDefault();
    setQuery((prev) => ({ ...prev, ...draft, page: 0 }));
  };

  const handleReset = () => {
    setDraft(EMPTY_SEARCH);
    setQuery((prev) => ({ ...prev, ...EMPTY_SEARCH, page: 0 }));
  };

  const openShipping = (delivery) => {
    setOpenedDelivery(null);
    setShippingTarget(delivery);
  };

  const handleShipped = () => {
    setShippingTarget(null);
    pushToast({ title: "송장을 등록했습니다", tone: "success", timeoutMs: 3000 });
    setQuery((prev) => ({ ...prev }));
    void refreshDeliveryCounts();
  };

  let list = <ListMessage>불러오는 중입니다</ListMessage>;
  if (error) {
    list = <Notice tone="error">{error}</Notice>;
  } else if (result?.content.length === 0) {
    list = <ListMessage>해당하는 주문이 없습니다.</ListMessage>;
  } else if (result) {
    list = (
      <ul className="border-t border-ink">
        {result.content.map((delivery) => (
          <DeliveryRow
            key={delivery.deliveryId}
            delivery={delivery}
            onShip={openShipping}
            onOpen={setOpenedDelivery}
          />
        ))}
      </ul>
    );
  }

  return (
    <>
      <PageHeader title="배송" />
      <TextTabs
        label="배송 상태"
        tabs={tabs}
        value={query.status}
        onChange={(status) => setQuery((prev) => ({ ...prev, status, page: 0 }))}
        className="mb-4"
      />

      <details className="mb-5">
        <summary className="w-fit cursor-pointer text-sm font-semibold underline underline-offset-4">
          주문 찾기
        </summary>
        <form onSubmit={handleSearch} className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
          <Input aria-label="주문번호" placeholder="주문번호" value={draft.orderNumber} onChange={changeDraft("orderNumber")} />
          <Input aria-label="받는 사람" placeholder="받는 사람" value={draft.receiver} onChange={changeDraft("receiver")} />
          <Input aria-label="상품명" placeholder="상품명" value={draft.productName} onChange={changeDraft("productName")} />
          <Select aria-label="택배사" value={draft.courierName} onChange={changeDraft("courierName")}>
            <option value="ALL">전체 택배사</option>
            {COURIERS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
          <Input type="date" aria-label="시작일" value={draft.dateFrom} onChange={changeDraft("dateFrom")} />
          <Input type="date" aria-label="종료일" value={draft.dateTo} onChange={changeDraft("dateTo")} />
          <Button variant="secondary" onClick={handleReset}>
            조건 지우기
          </Button>
          <Button type="submit">찾기</Button>
        </form>
      </details>

      {list}
      <Pagination
        page={query.page}
        totalPages={result?.totalPages ?? 1}
        onChange={(page) => setQuery((prev) => ({ ...prev, page }))}
      />

      {openedDelivery ? (
        <DeliveryDetailModal
          delivery={openedDelivery}
          onClose={() => setOpenedDelivery(null)}
          onShip={openShipping}
        />
      ) : null}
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
