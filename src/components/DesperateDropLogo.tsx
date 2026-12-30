export function DesperateDropLogo({
  className = "w-8 h-8",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="var(--brand)" />
      {/* Precision split-drop mark */}
      <path
        d="M18 6.5C18 6.5 26 14.6 26 20.6C26 25.0183 22.4183 28.6 18 28.6C13.5817 28.6 10 25.0183 10 20.6C10 14.6 18 6.5 18 6.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M14.5 21.5L18 17.5L21.5 21.5"
        stroke="var(--brand)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="24" r="1.4" fill="var(--brand)" />
    </svg>
  );
}
