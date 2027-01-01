import Button from "../../common/Button";

const STATUS_LABELS = {
  PREPARING: "배송 준비",
  SHIPPED: "배송 중",
  DELIVERED: "배송 완료",
  CANCELED: "취소됨",
};

export default function DeliveryRow({ delivery, onShip, onOpen }) {
  const orderNumber = delivery.orderNumber || delivery.orderId;
  const details = [orderNumber, `${delivery.quantity}개`, delivery.receiver].filter(Boolean).join(" · ");

  return (
    <li className="flex items-center gap-4 border-b border-line py-4">
      <div className="min-w-0 flex-1">
        {onOpen ? (
          <button
            type="button"
            onClick={() => onOpen(delivery)}
            className="block max-w-full truncate text-left font-semibold hover:underline hover:underline-offset-4"
          >
            {delivery.productName}
          </button>
        ) : (
          <p className="truncate font-semibold">{delivery.productName}</p>
        )}
        <p className="text-sm tabular-nums text-muted">{details}</p>
        {delivery.invoiceNumber ? (
          <p className="text-sm tabular-nums text-muted">
            {delivery.courierName} {delivery.invoiceNumber}
          </p>
        ) : null}
      </div>
      <span className="hidden whitespace-nowrap text-sm text-muted sm:block">
        {STATUS_LABELS[delivery.status] ?? delivery.status}
      </span>
      {delivery.status === "PREPARING" ? (
        <Button variant="secondary" size="sm" onClick={() => onShip(delivery)}>
          송장 입력
        </Button>
      ) : null}
      {delivery.status === "SHIPPED" ? (
        <a
          href={`https://tracker.delivery/#/${delivery.courierCode}/${delivery.invoiceNumber}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center whitespace-nowrap rounded-xs border border-field px-3.5 text-sm font-semibold hover:border-ink"
        >
          배송 조회
        </a>
      ) : null}
    </li>
  );
}
