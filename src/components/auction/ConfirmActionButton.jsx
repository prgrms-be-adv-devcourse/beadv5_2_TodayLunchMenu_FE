import { useState } from "react";

export default function ConfirmActionButton({ label, warning, confirmLabel, onConfirm }) {
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    try {
      setSubmitting(true);
      setError("");
      await onConfirm();
      setConfirming(false);
    } catch (nextError) {
      setError(nextError?.message || "요청을 처리하지 못했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="mt-2 h-10 w-full border border-gray-300 bg-white text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
      >
        {label}
      </button>
    );
  }

  return (
    <div className="mt-2 border border-red-200 bg-red-50 px-4 py-3">
      <p className="text-sm font-semibold text-red-700">{warning}</p>
      {error && <p className="mt-1 text-xs font-semibold text-red-600">{error}</p>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={submitting}
          onClick={() => { setConfirming(false); setError(""); }}
          className="h-9 border border-gray-300 bg-white text-sm text-gray-600 disabled:opacity-60"
        >
          돌아가기
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={confirm}
          className="h-9 bg-red-600 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
        >
          {submitting ? "처리 중..." : confirmLabel}
        </button>
      </div>
    </div>
  );
}
