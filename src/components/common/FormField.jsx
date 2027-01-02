import { cn } from "../../utils/cn";
import FieldError from "./FieldError";

export default function FormField({
  label,
  htmlFor,
  required = false,
  error,
  helpText,
  children,
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={htmlFor}
          className={cn(
            "block text-[15px] font-semibold",
            error ? "text-alert" : "text-ink"
          )}
        >
          {label}
          {required && <span className="ml-1 text-alert">*</span>}
        </label>
      )}

      {children}

      {error ? <FieldError message={error} /> : null}
      {!error && helpText ? (
        <p className="mt-1 text-sm text-muted">{helpText}</p>
      ) : null}
    </div>
  );
}