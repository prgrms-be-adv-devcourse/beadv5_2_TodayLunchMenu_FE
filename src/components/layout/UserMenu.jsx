import { Link } from "react-router-dom";

const itemClass =
  "block w-full px-4 py-2.5 text-left text-sm text-ink hover:bg-photo focus-visible:bg-photo";

export default function UserMenu({ label, links, onLogout }) {
  return (
    <div className="group relative hidden md:block">
      <button type="button" aria-haspopup="true" className="py-2 hover:underline hover:underline-offset-4">
        {label}
      </button>
      <div className="invisible absolute right-0 top-full z-50 w-40 border border-ink bg-white py-1 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        {links.map((link) => (
          <Link key={link.to} to={link.to} className={itemClass}>
            {link.label}
          </Link>
        ))}
        <button type="button" onClick={onLogout} className={`${itemClass} border-t border-line`}>
          로그아웃
        </button>
      </div>
    </div>
  );
}
