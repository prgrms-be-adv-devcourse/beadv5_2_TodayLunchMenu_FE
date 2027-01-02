const TYPE_LABELS = {
  WITHDRAWAL: "출금",
  CHARGE: "충전",
  ORDER_PAYMENT: "주문 결제",
  ORDER_REFUND: "주문 환불",
};

const TEXT_LABELS = [
  ["auction deposit hold", "경매 보증금 예치"],
  ["auction deposit refund", "경매 보증금 환불"],
  ["auction deposit release", "경매 보증금 정산"],
  ["order purchase", "주문 결제"],
  ["order payment", "주문 결제"],
  ["order refund", "주문 환불"],
  ["wallet charge", "지갑 충전"],
  ["wallet chage", "지갑 충전"],
  ["wallet withdrawal", "지갑 출금"],
  ["partial settlement", "정산"],
  ["monthly settlement", "정산"],
  ["withdrawal", "출금"],
  ["charge", "충전"],
];

function translateTransactionText(value) {
  const text = String(value ?? "").trim();
  const normalized = text.toLowerCase().replace(/[_\-\s]+/g, " ");
  return TEXT_LABELS.find(([prefix]) => normalized.startsWith(prefix))?.[1] ?? text;
}

function findTransactionLabel(transaction) {
  if (transaction.referenceType === "SETTLEMENT") return "정산";
  return (
    TYPE_LABELS[transaction.type] ||
    translateTransactionText(transaction.description) ||
    translateTransactionText(transaction.type) ||
    "거래"
  );
}

export { findTransactionLabel, translateTransactionText };
