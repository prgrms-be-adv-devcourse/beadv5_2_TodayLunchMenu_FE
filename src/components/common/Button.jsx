import { cn } from "../../utils/cn";

const variants = {
  primary: "border border-ink bg-ink text-white hover:bg-black/80",
  secondary: "border border-field bg-white text-ink hover:border-ink",
  ghost: "text-ink underline underline-offset-4 hover:no-underline",
  danger: "border border-alert bg-alert text-white hover:bg-alert/85",
};

const sizes = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-12 px-5 text-[15px]",
  lg: "h-[54px] px-6 text-base",
};

export default function Button({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  className,
  disabled = false,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-xs font-semibold transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-40",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
