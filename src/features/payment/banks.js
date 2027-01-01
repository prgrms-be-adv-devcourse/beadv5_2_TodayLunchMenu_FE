const BANKS = [
  { code: "KB", name: "국민은행" },
  { code: "SHINHAN", name: "신한은행" },
  { code: "WOORI", name: "우리은행" },
  { code: "HANA", name: "하나은행" },
  { code: "NH", name: "농협은행" },
  { code: "IBK", name: "기업은행" },
  { code: "KDB", name: "산업은행" },
  { code: "SC", name: "SC제일은행" },
  { code: "CITI", name: "씨티은행" },
  { code: "SUHYUP", name: "수협은행" },
  { code: "KAKAO", name: "카카오뱅크" },
  { code: "TOSS", name: "토스뱅크" },
  { code: "KBANK", name: "케이뱅크" },
  { code: "BUSAN", name: "부산은행" },
  { code: "IM", name: "iM뱅크" },
  { code: "GWANGJU", name: "광주은행" },
  { code: "JEONBUK", name: "전북은행" },
  { code: "KYONGNAM", name: "경남은행" },
  { code: "JEJU", name: "제주은행" },
  { code: "SAEMAUL", name: "새마을금고" },
  { code: "SHINHYUP", name: "신협" },
  { code: "POST", name: "우체국" },
];

function findBankCode(name) {
  return BANKS.find((bank) => bank.name === name)?.code ?? "";
}

function findBankName(code) {
  return BANKS.find((bank) => bank.code === code)?.name ?? "";
}

function normalizeAccountNumber(value) {
  return String(value ?? "").replace(/[-\s]/g, "");
}

function maskAccountNumber(value) {
  const digits = normalizeAccountNumber(value);
  if (digits.length <= 4) return "****";
  if (digits.length <= 8) return `${digits.slice(0, 2)}****${digits.slice(-2)}`;
  return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
}

export { BANKS, findBankCode, findBankName, maskAccountNumber, normalizeAccountNumber };
