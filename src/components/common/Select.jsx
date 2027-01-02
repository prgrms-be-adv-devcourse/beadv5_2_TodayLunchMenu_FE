import { forwardRef } from "react";
import { cn } from "../../utils/cn";

const Select = forwardRef(function Select({ className, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        "h-12 w-full rounded-xs border border-field bg-white px-3 text-base text-ink",
        "focus:border-ink focus:outline-1 focus:-outline-offset-1 focus:outline-ink",
        "disabled:bg-photo disabled:text-muted",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});

export default Select;
