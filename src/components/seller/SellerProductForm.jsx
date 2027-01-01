import Button from "../common/Button";
import FormField from "../common/FormField";
import Input from "../common/Input";

function formatFileSize(size) {
  if (!size) {
    return "0 B";
  }

  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }

  if (size >= 1024) {
    return `${Math.round(size / 1024)} KB`;
  }

  return `${size} B`;
}

export default function SellerProductForm({
  form,
  errors,
  categorySelection,
  categories,
  categoriesLoading,
  categoryError,
  imageConstraints,
  onChange,
  onCategoryChange,
  onIncreaseStock,
  onDecreaseStock,
  onImagesChange,
  onThumbnailSelect,
  onRemoveImage,
  onSubmit,
  submitText = "상품 등록",
  secondaryAction,
  aiDraftAction,
  auctionSection = null,
}) {
  const isAuction = form.type === "AUCTION";

  return (
    <form className="space-y-8" onSubmit={onSubmit}>
      <section className="border-t border-ink pt-5">
        <div className="grid grid-cols-1 gap-4">
          <FormField
            label="상품 이미지"
            htmlFor="images"
            error={errors.images}
            helpText={`최대 ${imageConstraints.maxFiles}개, ${imageConstraints.acceptedTypesLabel}, 파일당 최대 ${imageConstraints.maxFileSizeLabel}${imageConstraints.totalRequestSizeLabel ? `, 전체 최대 ${imageConstraints.totalRequestSizeLabel}` : ""}`}
          >
            <input
              id="images"
              type="file"
              accept={imageConstraints.accept}
              multiple
              onChange={onImagesChange}
              className="block w-full rounded-xs border border-field bg-white px-4 py-3 text-sm text-ink file:mr-4 file:rounded-xs file:border-0 file:bg-photo file:px-4 file:py-2 file:font-semibold file:text-ink hover:file:bg-photo"
            />
          </FormField>

          {form.images.length > 0 ? (
            <div className="rounded-xs bg-photo p-4 ring-1 ring-line">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink">선택한 이미지</h3>
                <span className="text-sm text-muted">총 {form.images.length}개</span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {form.images.map((image, index) => {
                  const isThumbnail = form.thumbnailIndex === index;

                  return (
                    <div
                      key={`${image.file.name}-${index}`}
                      className={[
                        "overflow-hidden rounded-xs bg-white ring-1 transition",
                        isThumbnail ? "ring-ink " : "ring-line",
                      ].join(" ")}
                    >
                      <div className="aspect-square bg-photo">
                        <img
                          src={image.previewUrl}
                          alt={image.file.name}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="space-y-3 p-4">
                        <div>
                          <p className="truncate text-sm font-semibold text-ink">{image.file.name}</p>
                          <p className="mt-1 text-sm text-muted">{formatFileSize(image.file.size)}</p>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <label className="flex items-center gap-2 text-sm font-medium text-ink">
                            <input
                              type="radio"
                              name="thumbnailImage"
                              checked={isThumbnail}
                              onChange={() => onThumbnailSelect(index)}
                            />
                            썸네일
                          </label>

                          {isThumbnail ? (
                            <span className="rounded-full bg-photo px-2 py-1 text-sm font-bold text-ink">
                              대표 이미지
                            </span>
                          ) : null}
                        </div>

                        <Button type="button" variant="ghost" size="sm" className="w-full" onClick={() => onRemoveImage(index)}>
                          제거
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {aiDraftAction}

          <FormField label="상품 유형" htmlFor="type" required error={errors.type}>
            <div className="flex gap-3">
              {[
                { value: "GENERAL", label: "일반" },
                { value: "AUCTION", label: "경매" },
              ].map((option) => {
                const checked = form.type === option.value;
                return (
                  <label
                    key={option.value}
                    className={[
                      "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xs px-4 py-3 text-sm font-semibold transition",
                      checked
                        ? "bg-ink text-white "
                        : "border border-field text-ink hover:border-ink",
                    ].join(" ")}
                  >
                    <input
                      type="radio"
                      name="type"
                      value={option.value}
                      checked={checked}
                      onChange={onChange("type")}
                      className="sr-only"
                    />
                    {option.label}
                  </label>
                );
              })}
            </div>
          </FormField>

          <FormField label="상품명" htmlFor="title" required error={errors.title}>
            <Input
              id="title"
              placeholder="예: 수제 머그컵"
              value={form.title}
              onChange={onChange("title")}
              error={!!errors.title}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="대분류"
              htmlFor="categoryDepth0"
              required
              error={errors.categoryId && !categorySelection.depth0Id ? errors.categoryId : undefined}
              helpText={categoriesLoading.depth0 ? "대분류를 불러오는 중입니다." : undefined}
            >
              <select
                id="categoryDepth0"
                value={categorySelection.depth0Id}
                onChange={(event) => onCategoryChange("depth0Id", event.target.value)}
                disabled={categoriesLoading.depth0}
                className="h-12 w-full rounded-xs border border-field bg-white px-3 text-base text-ink focus:border-ink disabled:bg-photo disabled:text-muted"
              >
                <option value="">대분류 선택</option>
                {categories.depth0.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label="중분류"
              htmlFor="categoryDepth1"
              error={categoryError || undefined}
              helpText={
                !categorySelection.depth0Id
                  ? "대분류를 먼저 선택해 주세요."
                  : categoriesLoading.depth1
                    ? "중분류를 불러오는 중입니다."
                    : categories.depth1.length === 0
                      ? "등록된 중분류가 없어 건너뜁니다."
                      : "선택 사항입니다."
              }
            >
              <select
                id="categoryDepth1"
                value={categorySelection.depth1Id}
                onChange={(event) => onCategoryChange("depth1Id", event.target.value)}
                disabled={!categorySelection.depth0Id || categoriesLoading.depth1 || categories.depth1.length === 0}
                className="h-12 w-full rounded-xs border border-field bg-white px-3 text-base text-ink focus:border-ink disabled:bg-photo disabled:text-muted"
              >
                <option value="">중분류 선택</option>
                {categories.depth1.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          {isAuction ? (
            <div className="rounded-xs bg-photo px-4 py-3 text-sm text-ink ring-1 ring-line">
              경매 상품은 <span className="font-bold">재고 1개</span>로 고정되며,{" "}
              <span className="font-bold">가격은 시작가</span>로 자동 설정됩니다.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="재고"
                htmlFor="stockQuantity"
                required
                error={errors.stockQuantity}
                helpText="최소 1개 이상"
              >
                <div className="flex h-12 items-center rounded-xs border border-field px-1">
                  <button
                    type="button"
                    onClick={onDecreaseStock}
                    className="flex h-10 w-10 items-center justify-center rounded-xs text-ink transition hover:bg-white"
                  >
                    -
                  </button>

                  <input
                    id="stockQuantity"
                    type="number"
                    min="1"
                    step="1"
                    value={form.stockQuantity}
                    onChange={onChange("stockQuantity")}
                    className="w-full bg-transparent text-center font-bold outline-none"
                  />

                  <button
                    type="button"
                    onClick={onIncreaseStock}
                    className="flex h-10 w-10 items-center justify-center rounded-xs text-ink transition hover:bg-white"
                  >
                    +
                  </button>
                </div>
              </FormField>

              <FormField
                label="가격"
                htmlFor="price"
                required
                error={errors.price}
                helpText="1,000원 이상 정수"
              >
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-muted">
                    원
                  </span>
                  <Input
                    id="price"
                    type="number"
                    min="1000"
                    step="1"
                    placeholder="1000"
                    value={form.price}
                    onChange={onChange("price")}
                    error={!!errors.price}
                    className="pl-10 text-right"
                  />
                </div>
              </FormField>
            </div>
          )}

          <FormField
            label="상세 설명"
            htmlFor="description"
            error={errors.description}
            helpText="비워둘 수 있습니다."
          >
            <textarea
              id="description"
              rows={5}
              placeholder="상품 설명을 입력해 주세요."
              value={form.description}
              onChange={onChange("description")}
              className="w-full rounded-xs border border-field p-3 text-base text-ink placeholder:text-muted focus:border-ink"
            />
          </FormField>
        </div>
      </section>

      {auctionSection}

      <div className="grid grid-cols-2 gap-4">
        {secondaryAction}
        <Button type="submit" size="lg" className="w-full">
          {submitText}
        </Button>
      </div>
    </form>
  );
}

