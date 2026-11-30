"use client";

export default function BrandMark({ size = "default", withWordmark = false, className = "" }) {
  const sizeClass = size === "small" ? "brand-mark-small" : size === "large" ? "brand-mark-large" : "";

  return (
    <span className={`brand-lockup ${withWordmark ? "brand-lockup-with-wordmark" : ""} ${className}`}>
      <span className={`brand-mark ${sizeClass}`} aria-hidden="true">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <path d="M14 17h12c10 0 16 6.4 16 15s-6 15-16 15H14V17zm7 7v16h5c5.7 0 9-3 9-8s-3.3-8-9-8h-5z" fill="currentColor" />
          <path d="M39 46h11" stroke="var(--brand-mark-accent)" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </span>
      {withWordmark && (
        <span className="brand-wordmark">
          <span className="brand-wordmark-main">Dev Software</span>
        </span>
      )}
    </span>
  );
}
