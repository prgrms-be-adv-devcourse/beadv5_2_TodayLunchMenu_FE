import Button from "../common/Button";

function hasDraftValue(draft) {
  return Boolean(
    draft?.suggestedTitle ||
      draft?.suggestedDescription ||
      draft?.suggestedPrice ||
      draft?.notes ||
      draft?.suggestedKeywords?.length
  );
}

export default function AiProductDraftAssistant({
  disabled,
  loading,
  draft,
  error,
  helperText,
  onGenerate,
  onApply,
}) {
  const hasDraft = hasDraftValue(draft);

  return (
    <div className="rounded-xs bg-white p-4 ring-1 ring-line">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-lg font-extrabold tracking-tight text-ink">
            AI로 상품 초안 만들기
          </h3>
          <p className="mt-1 text-sm leading-6 text-muted">
            등록한 이미지를 분석해 상품명, 설명, 가격 초안을 제안합니다.
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={onGenerate}
          disabled={disabled || loading}
          className="shrink-0"
        >
          {loading ? "이미지 분석 중..." : "AI 초안 만들기"}
        </Button>
      </div>

      {helperText ? (
        <p className="mt-3 text-sm font-medium text-ink">{helperText}</p>
      ) : null}

      {error ? (
        <p className="mt-3 rounded-xs bg-photo px-3 py-2 text-sm font-medium text-alert">
          {error}
        </p>
      ) : null}

      {hasDraft ? (
        <div className="mt-4 rounded-xs bg-white p-4 ring-1 ring-line">
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <p className="text-sm font-bold text-ink">
                상품명
              </p>
              <p className="mt-1 text-sm font-bold text-ink">
                {draft.suggestedTitle || "-"}
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-ink">
                가격
              </p>
              <p className="mt-1 text-sm font-bold text-ink">
                {draft.suggestedPrice ? `${draft.suggestedPrice}원` : "-"}
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-ink">
                키워드
              </p>
              <p className="mt-1 text-sm font-bold text-ink">
                {draft.suggestedKeywords?.length
                  ? draft.suggestedKeywords.join(", ")
                  : "-"}
              </p>
            </div>
          </div>

          {draft.suggestedDescription ? (
            <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted">
              {draft.suggestedDescription}
            </p>
          ) : null}

          {draft.notes ? (
            <p className="mt-3 rounded-xs bg-photo px-3 py-2 text-sm font-medium text-ink">
              {draft.notes}
            </p>
          ) : null}

          <div className="mt-4 flex justify-end">
            <Button type="button" size="sm" onClick={onApply}>
              폼에 적용
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
