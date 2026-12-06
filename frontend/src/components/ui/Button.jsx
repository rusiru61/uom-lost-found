import { Link } from "react-router-dom";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition disabled:pointer-events-none disabled:opacity-50";

const variants = {
  primary: "bg-brand-gradient text-white shadow-soft hover:brightness-110",
  secondary:
    "border border-line bg-white text-ink hover:border-brand-500/40 hover:bg-brand-50",
  danger: "border border-lost/30 bg-white text-lost hover:bg-lost/5",
  ghost: "text-muted hover:bg-black/5 hover:text-ink",
};

const sizes = {
  sm: "px-4 py-2 text-sm",
  md: "px-6 py-3 text-sm",
  lg: "px-8 py-4 text-base",
};

/** Renders a router <Link> when `to` is passed, otherwise a <button>. */
function Button({
  to,
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}) {
  const classes = `${base} ${variants[variant]} ${sizes[size]} ${className}`;

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    );
  }

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  );
}

export default Button;
