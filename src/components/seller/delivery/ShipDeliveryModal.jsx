import { useState } from "react";

import { ApiError } from "../../../api/client";
import { COURIERS } from "../../../features/seller/couriers";
import { shipDeliveryApi } from "../../../features/seller/sellerDeliveryApi";
import Button from "../../common/Button";
import FieldError from "../../common/FieldError";
import FormField from "../../common/FormField";
import Input from "../../common/Input";
import Modal from "../../common/Modal";
import Select from "../../common/Select";

export default function ShipDeliveryModal({ delivery, onClose, onShipped }) {
  const [courier, setCourier] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedInvoice = invoiceNumber.trim();

    if (!courier) {
      setError("택배사를 선택해 주세요.");
      return;
    }
    if (!trimmedInvoice) {
      setError("송장번호를 입력해 주세요.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      await shipDeliveryApi(delivery.deliveryId, { courier, invoiceNumber: trimmedInvoice });
      onShipped();
    } catch (shipError) {
      setError(shipError instanceof ApiError ? shipError.message : "송장을 등록하지 못했습니다.");
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={submitting ? undefined : onClose}
      title="송장 입력"
      description={`${delivery.productName} · ${delivery.receiver || "받는 사람 없음"}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="택배사" htmlFor="courier">
          <Select id="courier" value={courier} onChange={(event) => setCourier(event.target.value)}>
            <option value="">선택해 주세요</option>
            {COURIERS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="송장번호" htmlFor="invoiceNumber">
          <Input
            id="invoiceNumber"
            inputMode="numeric"
            value={invoiceNumber}
            onChange={(event) => setInvoiceNumber(event.target.value)}
          />
        </FormField>
        <FieldError message={error} />
        <div className="flex gap-2 pt-1">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={submitting}>
            취소
          </Button>
          <Button type="submit" className="flex-1" disabled={submitting}>
            {submitting ? "등록 중" : "송장 등록"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
