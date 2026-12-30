export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="9" fill="#17352d" />
      <path
        d="M10 11.5 15 21M22 11.5 17 21M12 10.5h8"
        stroke="#f6f1e7"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="9.5" cy="10" r="2.7" fill="#ff694a" />
      <circle cx="22.5" cy="10" r="2.7" fill="#f6f1e7" />
      <circle cx="16" cy="22.5" r="2.7" fill="#7ad1b6" />
    </svg>
  );
}
