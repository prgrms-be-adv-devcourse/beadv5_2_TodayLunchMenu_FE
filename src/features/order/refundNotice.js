function formatWon(value) {
  return `${new Intl.NumberFormat("ko-KR").format(value)}원`;
}

function hasDepositAtStake(order) {
  return order?.orderType === "AUCTION" && order.auctionDepositAmount !== 0;
}

function describeForfeit(depositAmount, cancelAmount) {
  const known = depositAmount !== null;
  const paid = `결제한 ${formatWon(cancelAmount)}만 환불됩니다.`;
  const depositRows = known
    ? [
        { label: "낙찰가", value: formatWon(cancelAmount + depositAmount) },
        { label: "돌려받지 못하는 보증금", value: `-${formatWon(depositAmount)}` },
      ]
    : [];

  return {
    cancelNotice: known
      ? `${paid} 보증금 ${formatWon(depositAmount)}은 돌려받을 수 없습니다.`
      : `${paid} 보증금은 돌려받을 수 없습니다.`,
    returnNotice: null,
    confirmTitle: known
      ? `보증금 ${formatWon(depositAmount)}을 돌려받지 못합니다`
      : "보증금을 돌려받지 못합니다",
    confirmDescription: `${paid} 취소하면 되돌릴 수 없습니다.`,
    acknowledgementLabel: "보증금을 돌려받지 못하는 것을 확인했습니다",
    rows: [
      ...depositRows,
      { label: "환불 예정 금액", value: formatWon(cancelAmount), emphasized: true },
    ],
  };
}

function describeDepositReturn(depositAmount, returnAmount, headerLabel) {
  const known = depositAmount !== null;
  const target = known
    ? `결제한 ${formatWon(returnAmount)}과 보증금 ${formatWon(depositAmount)}을 모두`
    : "결제한 금액과 보증금을 모두";
  const notice = `판매자가 물건을 받아 확인하고 승인하면 ${target} 돌려받습니다. 보증금은 지갑으로 들어갑니다. 승인되지 않으면 환불되지 않습니다.`;
  const depositRows = known
    ? [{ label: "승인되면 돌려받는 보증금 (지갑)", value: formatWon(depositAmount), emphasized: true }]
    : [];

  return {
    cancelNotice: null,
    returnNotice: notice,
    confirmTitle: `${headerLabel}을 진행할까요?`,
    confirmDescription: notice,
    acknowledgementLabel: null,
    rows: [
      { label: "승인되면 환불되는 결제액", value: formatWon(returnAmount), emphasized: true },
      ...depositRows,
    ],
  };
}

function describeRefundAmounts(itemCount, cancelAmount, returnAmount) {
  const target = `선택한 ${itemCount}개 상품에 대해`;
  if (returnAmount === 0) {
    return `${target} ${formatWon(cancelAmount)}이 환불됩니다.`;
  }
  if (cancelAmount === 0) {
    return `${target} 판매자가 물건을 확인하고 승인하면 ${formatWon(returnAmount)}이 환불됩니다.`;
  }
  return `${target} 취소 금액 ${formatWon(cancelAmount)}이 환불되고, 반품 금액 ${formatWon(returnAmount)}은 판매자가 물건을 확인하고 승인하면 환불됩니다.`;
}

function describeRefund({ order, headerLabel, itemCount, cancelAmount, returnAmount }) {
  if (hasDepositAtStake(order) && cancelAmount > 0) {
    return describeForfeit(order.auctionDepositAmount, cancelAmount);
  }
  if (hasDepositAtStake(order) && returnAmount > 0) {
    return describeDepositReturn(order.auctionDepositAmount, returnAmount, headerLabel);
  }
  return {
    cancelNotice: "전액 환불됩니다.",
    returnNotice: null,
    confirmTitle: `${headerLabel}을 진행할까요?`,
    confirmDescription: describeRefundAmounts(itemCount, cancelAmount, returnAmount),
    acknowledgementLabel: null,
    rows: [
      { label: "환불 예정 금액", value: formatWon(cancelAmount + returnAmount), emphasized: true },
    ],
  };
}

export { describeRefund };
