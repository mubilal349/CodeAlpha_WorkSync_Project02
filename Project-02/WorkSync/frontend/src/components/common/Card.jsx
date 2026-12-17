function Card({
  children,
  title,
  description,
  action,
  padding = "md",
  className = "",
  headerClassName = "",
  contentClassName = "",
  ...props
}) {
  const paddingStyles = {
    none: "",
    sm: "p-4",
    md: "p-5",
    lg: "p-6",
  };

  return (
    <section
      className={`rounded-2xl border border-border bg-card shadow-sm ${className}`}
      {...props}
    >
      {(title || description || action) && (
        <div
          className={`flex items-start justify-between gap-4 ${
            paddingStyles[padding]
          } ${headerClassName}`}
        >
          <div className="min-w-0">
            {title && (
              <h3 className="text-base font-semibold text-foreground">
                {title}
              </h3>
            )}

            {description && (
              <p className="mt-1 text-sm text-muted-foreground">
                {description}
              </p>
            )}
          </div>

          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}

      <div
        className={`${paddingStyles[padding]} ${
          title || description || action ? "pt-0" : ""
        } ${contentClassName}`}
      >
        {children}
      </div>
    </section>
  );
}

export default Card;
