import { forwardRef } from "react";

const Textarea = forwardRef(function Textarea(
  {
    label,
    error,
    hint,
    id,
    className = "",
    rows = 4,
    required = false,
    resize = "vertical",
    ...props
  },
  ref,
) {
  const textareaId = id || props.name;

  const resizeStyles = {
    none: "resize-none",
    vertical: "resize-y",
    horizontal: "resize-x",
    both: "resize",
  };

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={textareaId}
          className="block text-sm font-medium text-foreground"
        >
          {label}
          {required && <span className="ml-1 text-danger">*</span>}
        </label>
      )}

      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error
            ? `${textareaId}-error`
            : hint
              ? `${textareaId}-hint`
              : undefined
        }
        className={`w-full rounded-xl border bg-card px-3.5 py-3 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60 ${
          error
            ? "border-danger focus:border-danger focus:ring-danger/15"
            : "border-border"
        } ${resizeStyles[resize] || resizeStyles.vertical} ${className}`}
        {...props}
      />

      {error && (
        <p id={`${textareaId}-error`} className="text-xs text-danger">
          {error}
        </p>
      )}

      {!error && hint && (
        <p id={`${textareaId}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
});

export default Textarea;
