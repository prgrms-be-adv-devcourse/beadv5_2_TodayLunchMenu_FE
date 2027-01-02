import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { ApiError } from "../../api/client";
import ConfirmModal from "../../components/common/ConfirmModal";
import Input from "../../components/common/Input";
import ListMessage from "../../components/common/ListMessage";
import Notice from "../../components/common/Notice";
import PageHeader from "../../components/common/PageHeader";
import TextTabs from "../../components/common/TextTabs";
import { deleteProductApi, getSellerProductsApi } from "../../features/product/productApi";
import { cn } from "../../utils/cn";
import { formatWon } from "../../utils/format";

const LOW_STOCK = 10;

function ProductRow({ product, onDelete }) {
  const soldOut = product.status === "SOLD_OUT" || product.stockCount <= 0;

  return (
    <li className="flex items-center gap-4 border-b border-line py-3.5">
      <Link
        to={`/seller/products/${product.id}/edit`}
        className="group flex min-w-0 flex-1 items-center gap-4"
      >
        <span className="h-16 w-16 flex-none overflow-hidden bg-photo">
          {product.image ? (
            <img src={product.image} alt="" className="h-full w-full object-cover" />
          ) : (
            <span aria-hidden="true" className="block p-1.5 text-[11px] font-bold leading-tight">
              {product.name.slice(0, 12)}
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold group-hover:underline group-hover:underline-offset-4">
            {product.name}
          </span>
          <span className="block truncate text-sm text-muted">
            {product.category} ·{" "}
            <span className={cn(product.stockCount <= LOW_STOCK && "text-alert")}>
              {soldOut ? "품절" : `재고 ${product.stockCount}개`}
            </span>
          </span>
          <span className="block font-bold tabular-nums md:hidden">{formatWon(product.price)}</span>
        </span>
        <span className="hidden font-bold tabular-nums md:block">{formatWon(product.price)}</span>
      </Link>
      <button
        type="button"
        onClick={() => onDelete(product)}
        aria-label={`${product.name} 삭제`}
        className="flex-none p-2 text-sm text-muted hover:text-alert hover:underline hover:underline-offset-4"
      >
        삭제
      </button>
    </li>
  );
}

export default function SellerProductListPage() {
  const [keyword, setKeyword] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const { items } = await getSellerProductsApi({ page: 0, size: 50 });
        if (!cancelled) setProducts(items.filter((product) => product.status !== "INACTIVE"));
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof ApiError ? loadError.message : "상품 목록을 불러오지 못했습니다.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleProducts = useMemo(() => {
    const trimmed = keyword.trim().toLowerCase();
    return products.filter(
      (product) =>
        (filter === "ALL" || product.status === filter) &&
        product.name.toLowerCase().includes(trimmed),
    );
  }, [products, keyword, filter]);

  const countStatus = (status) => products.filter((product) => product.status === status).length;
  const tabs = [
    { value: "ALL", label: `전체 ${products.length}` },
    { value: "ACTIVE", label: `판매 중 ${countStatus("ACTIVE")}` },
    { value: "SOLD_OUT", label: `품절 ${countStatus("SOLD_OUT")}` },
  ];

  const handleDelete = async () => {
    if (deleting) return;
    try {
      setDeleting(true);
      setError("");
      await deleteProductApi(deleteTarget.id);
      setProducts((prev) => prev.filter((product) => product.id !== deleteTarget.id));
    } catch (deleteError) {
      setError(deleteError instanceof ApiError ? deleteError.message : "상품을 삭제하지 못했습니다.");
    } finally {
      setDeleteTarget(null);
      setDeleting(false);
    }
  };

  let list = <ListMessage>불러오는 중입니다</ListMessage>;
  if (!loading && visibleProducts.length === 0) {
    list = (
      <ListMessage>
        {products.length === 0 ? "등록한 상품이 없습니다." : "조건에 맞는 상품이 없습니다."}
      </ListMessage>
    );
  } else if (!loading) {
    list = (
      <ul className="border-t border-ink">
        {visibleProducts.map((product) => (
          <ProductRow key={product.id} product={product} onDelete={setDeleteTarget} />
        ))}
      </ul>
    );
  }

  return (
    <>
      <PageHeader
        title="상품"
        action={
          <Link
            to="/seller/products/new"
            className="inline-flex h-11 items-center rounded-xs bg-ink px-5 text-[15px] font-semibold text-white hover:bg-black/80"
          >
            상품 등록
          </Link>
        }
      />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <TextTabs label="상품 상태" tabs={tabs} value={filter} onChange={setFilter} />
        <Input
          type="search"
          aria-label="내 상품 검색"
          placeholder="내 상품 검색"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          className="h-11 md:w-72"
        />
      </div>

      {error ? (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      ) : null}
      {list}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="상품을 삭제할까요?"
        description={deleteTarget ? `'${deleteTarget.name}' 상품을 삭제합니다.` : ""}
        confirmText={deleting ? "삭제 중" : "삭제"}
        confirmVariant="danger"
        onConfirm={handleDelete}
      />
    </>
  );
}
