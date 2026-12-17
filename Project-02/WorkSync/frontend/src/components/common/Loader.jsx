import { LoaderCircle } from "lucide-react";

function Loader({
  size = "md",
  label = "Loading...",
  fullScreen = false,
  className = "",
}) {
  const sizes = {
    sm: "size-4",
    md: "size-7",
    lg: "size-10",
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center justify-center gap-3 ${
        fullScreen ? "min-h-screen" : "py-6"
      } ${className}`}
    >
      <LoaderCircle
        className={`animate-spin text-primary ${sizes[size] || sizes.md}`}
      />
      {label && <span className="text-sm text-muted-foreground">{label}</span>}
    </div>
  );
}

export default Loader;
