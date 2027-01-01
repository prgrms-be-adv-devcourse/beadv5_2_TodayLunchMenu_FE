import { Link, NavLink } from "react-router-dom";

import { useAuth } from "../../features/auth/useAuth";
import { clearCartState } from "../../features/cart/useCart";
import { useNotification } from "../../features/notification/useNotification";
import { cn } from "../../utils/cn";
import SessionExpiryNotice from "../layout/SessionExpiryNotice";
import UserMenu from "../layout/UserMenu";

const USER_LINKS = [
  { to: "/me", label: "마이페이지" },
  { to: "/withdrawals", label: "출금" },
  { to: "/seller/account", label: "계좌 변경" },
];

const navClass = ({ isActive }) =>
  cn(
    "relative flex h-[46px] items-center gap-1 whitespace-nowrap text-[15px] font-semibold",
    "after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-white",
    isActive ? "text-white" : "text-white/70 after:hidden hover:text-white",
  );

export default function SellerHeader({ user, preparingCount }) {
  const { logout } = useAuth();
  const { unreadCount } = useNotification();

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // API 호출이 실패해도 로컬 인증 상태는 useAuth.logout이 지운다.
    } finally {
      clearCartState();
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-ink text-white [&_:focus-visible]:outline-white">
      <div className="mx-auto max-w-[1240px] px-4 md:px-6">
        <div className="flex h-[54px] items-center gap-2.5 md:h-[60px] md:gap-3.5">
          <Link to="/seller/me" className="logo-type text-[16px] md:text-[21px]">
            GOODSMALL
          </Link>
          <span className="border-l border-white/40 pl-2.5 text-sm font-bold md:pl-3.5 md:text-[15px]">
            판매자 센터
          </span>
          <div className="ml-auto flex items-center gap-4 text-[13px] md:gap-5 md:text-sm">
            <SessionExpiryNotice enabled={Boolean(user)} />
            <Link to="/">쇼핑몰</Link>
            <Link to="/notifications" className="hidden md:block">
              알림{unreadCount > 0 ? <b className="ml-1">{unreadCount > 99 ? "99+" : unreadCount}</b> : null}
            </Link>
            <UserMenu label={`${user?.nickname || "판매자"}님`} links={USER_LINKS} onLogout={handleLogout} />
          </div>
        </div>
        <nav
          aria-label="판매자 메뉴"
          className="flex justify-between border-t border-white/20 md:justify-start md:gap-[30px]"
        >
          <NavLink to="/seller/me" className={navClass}>
            홈
          </NavLink>
          <NavLink to="/seller/delivery" className={navClass}>
            배송
            {preparingCount > 0 ? <b className="text-[#ff6b6b]">{preparingCount}</b> : null}
          </NavLink>
          <NavLink to="/seller/products" className={navClass}>
            상품
          </NavLink>
          <NavLink to="/seller/settlements" className={navClass}>
            정산
          </NavLink>
          <NavLink to="/seller/refunds" className={navClass}>
            환불
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
