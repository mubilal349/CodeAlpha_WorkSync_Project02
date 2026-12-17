import { forwardRef } from "react";
import { Loader2 } from "lucide-react";

const baseStyles =
  "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50";

const variants = {
  primary:
    "bg-primary text-primary-foreground shadow-sm hover:opacity-90 active:scale-[0.98]",

  secondary: "border border-border bg-card text-foreground hover:bg-muted",

  outline: "border border-border bg-transparent text-foreground hover:bg-muted",

  ghost: "bg-transparent text-foreground hover:bg-muted",

  danger: "bg-danger text-white hover:opacity-90",

  link: "bg-transparent text-primary underline-offset-4 hover:underline",
};

const sizes = {
  sm: "h-9 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-sm",
  icon: "size-10 p-0",
};

const Button = forwardRef(function Button(
  {
    children,
    variant = "primary",
    size = "md",
    loading = false,
    disabled = false,
    fullWidth = false,
    className = "",
    type = "button",
    ...props
  },
  ref,
) {
  const variantStyle = variants[variant] || variants.primary;
  const sizeStyle = sizes[size] || sizes.md;

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`${baseStyles} ${variantStyle} ${sizeStyle} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...props}
    >
      {loading && (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      )}

      {children}
    </button>
  );
});

export default Button;
