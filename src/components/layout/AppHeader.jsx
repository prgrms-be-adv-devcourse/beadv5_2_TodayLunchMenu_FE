import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useOngoingAuctionCount } from "../../features/auction/useOngoingAuctionCount";
import { useAuth } from "../../features/auth/useAuth";
import { clearCartState, useCart } from "../../features/cart/useCart";
import { useNotification } from "../../features/notification/useNotification";
import { useCategories } from "../../features/product/useProducts";
import { cn } from "../../utils/cn";
import SessionExpiryNotice from "./SessionExpiryNotice";
import UserMenu from "./UserMenu";

function SearchForm({ keyword }) {
  const navigate = useNavigate();
  const [value, setValue] = useState(keyword);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = value.trim();
    navigate(trimmed ? `/products?${new URLSearchParams({ keyword: trimmed })}` : "/products");
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="order-3 flex w-full items-center border-b-2 border-ink md:order-none md:max-w-[440px] md:flex-1"
    >
      <input
        type="search"
        aria-label="상품 검색"
        placeholder="상품명을 입력하세요"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-muted md:text-[15px]"
      />
      <button type="submit" aria-label="검색" className="p-2">
        <Search className="h-5 w-5" strokeWidth={2.2} />
      </button>
    </form>
  );
}

function CategoryLink({ to, active, children, className }) {
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-12 flex-none items-center gap-1 text-[15px] font-semibold",
        "after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:bg-ink after:transition-transform after:duration-200",
        active ? "after:scale-x-100" : "after:scale-x-0 hover:after:scale-x-100",
        className,
      )}
    >
      {children}
    </Link>
  );
}

function findRootId(categories, categoryId) {
  let current = categories.find((category) => category.id === categoryId);
  while (current?.parentId) {
    const parentId = current.parentId;
    current = categories.find((category) => category.id === parentId);
  }
  return current?.id ?? null;
}

export default function AppHeader() {
  const { pathname, search } = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const { unreadCount } = useNotification();
  const { cartCount } = useCart();
  const { categories } = useCategories();
  const auctionCount = useOngoingAuctionCount();

  const isLoggedIn = isAuthenticated && Boolean(user);
  const params = new URLSearchParams(search);
  const keyword = pathname === "/products" ? params.get("keyword") ?? "" : "";
  const categoryId = pathname === "/products" ? params.get("categoryId") : null;
  const rootCategories = useMemo(
    () => categories.filter((category) => !category.parentId),
    [categories],
  );
  const activeRootId = useMemo(
    () => findRootId(categories, categoryId),
    [categories, categoryId],
  );

  useEffect(() => {
    if (!isLoggedIn) {
      clearCartState();
    }
  }, [isLoggedIn]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // API 호출이 실패해도 로컬 인증 상태는 useAuth.logout이 지운다.
    } finally {
      clearCartState();
    }
  };

  const menuLinks = [
    user?.role === "ADMIN"
      ? { to: "/admin", label: "관리자 페이지" }
      : { to: "/me", label: "마이페이지" },
    { to: "/orders", label: "주문내역" },
    { to: "/deposits", label: "예치금" },
    { to: "/withdrawals", label: "출금" },
    ...(user?.role === "SELLER" ? [{ to: "/seller/me", label: "판매자 센터" }] : []),
  ];

  return (
    <header className="sticky -top-[104px] z-50 border-b border-line bg-white md:-top-[76px]">
      <div className="mx-auto max-w-[1240px] px-4 md:px-6">
        <div className="flex h-[104px] flex-wrap content-center items-center gap-x-4 gap-y-1 md:h-[76px] md:flex-nowrap md:gap-10">
          <Link to="/" className="logo-type text-[19px] md:text-[23px]">
            GOODSMALL
          </Link>

          <SearchForm key={keyword} keyword={keyword} />

          <div className="ml-auto flex items-center gap-4 whitespace-nowrap text-sm md:gap-6 md:text-[15px]">
            <SessionExpiryNotice enabled={isLoggedIn} />
            <Link to={isLoggedIn ? "/cart" : "/login?redirect=%2Fcart"}>
              장바구니{cartCount > 0 ? <b className="ml-1">{cartCount}</b> : null}
            </Link>
            {isLoggedIn ? (
              <>
                <Link to="/notifications">
                  알림{unreadCount > 0 ? <b className="ml-1">{unreadCount > 99 ? "99+" : unreadCount}</b> : null}
                </Link>
                <UserMenu label="마이" links={menuLinks} onLogout={handleLogout} />
                <Link to="/me" className="md:hidden">
                  마이
                </Link>
              </>
            ) : (
              <>
                <Link to="/login">로그인</Link>
                <Link to="/signup" className="hidden md:block">
                  회원가입
                </Link>
              </>
            )}
          </div>
        </div>

        <nav
          aria-label="상품 카테고리"
          className="-mx-4 flex gap-[22px] overflow-x-auto px-4 scrollbar-hide md:mx-0 md:gap-[30px] md:px-0"
        >
          <CategoryLink to="/" active={pathname === "/"}>
            홈
          </CategoryLink>
          <CategoryLink to="/products" active={pathname === "/products" && !categoryId && !keyword}>
            전체
          </CategoryLink>
          {rootCategories.map((category) => (
            <CategoryLink
              key={category.id}
              to={`/products?categoryId=${category.id}`}
              active={category.id === activeRootId}
            >
              {category.name}
            </CategoryLink>
          ))}
          <span aria-hidden="true" className="my-4 flex-none border-l border-field" />
          <CategoryLink to="/auctions" active={pathname.startsWith("/auctions")}>
            경매
            {auctionCount > 0 ? <b className="font-extrabold text-alert">{auctionCount}</b> : null}
          </CategoryLink>
        </nav>
      </div>
    </header>
  );
}
