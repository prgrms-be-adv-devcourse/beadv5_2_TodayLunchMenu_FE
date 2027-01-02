import { cn } from "../../utils/cn";

export default function Notice({ tone = "info", className, children }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "border-l-[3px] bg-photo px-4 py-3 text-[15px]",
        tone === "error" ? "border-alert text-alert" : "border-ink",
        className,
      )}
    >
      {children}
    </p>
  );
}
