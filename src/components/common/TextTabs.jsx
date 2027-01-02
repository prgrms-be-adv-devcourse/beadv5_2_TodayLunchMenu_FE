import { cn } from "../../utils/cn";

export default function TextTabs({ label, tabs, value, onChange, className }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("-mx-4 flex gap-5 overflow-x-auto px-4 scrollbar-hide md:mx-0 md:px-0", className)}
    >
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={tab.value === value}
          onClick={() => onChange(tab.value)}
          className={cn(
            "flex-none py-1.5 text-[15px]",
            tab.value === value ? "font-bold text-ink" : "text-muted hover:text-ink",
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
