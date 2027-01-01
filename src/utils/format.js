const numberFormat = new Intl.NumberFormat("ko-KR");

function formatWon(value) {
  return `${numberFormat.format(Number(value) || 0)}원`;
}

function formatDateTime(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short" });
}

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("ko-KR", { dateStyle: "medium" });
}

export { formatDate, formatDateTime, formatWon };
