import { forwardRef } from "react";
import { cn } from "../../utils/cn";

const Input = forwardRef(function Input(
  { className, error = false, disabled = false, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      disabled={disabled}
      aria-invalid={error}
      className={cn(
        "h-12 w-full rounded-xs border border-field bg-white px-3 text-base text-ink transition-colors",
        "placeholder:text-muted focus:border-ink focus:outline-1 focus:-outline-offset-1 focus:outline-ink",
        error && "border-alert focus:border-alert focus:outline-alert",
        disabled && "cursor-not-allowed bg-photo text-muted",
        className,
      )}
      {...props}
    />
  );
});

export default Input;
