export function DropRouterLogo({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="7" fill="var(--brand)" />
      <path
        d="M18 6.5C18 6.5 26.5 14.9 26.5 21.1C26.5 25.8 22.7 29.5 18 29.5C13.3 29.5 9.5 25.8 9.5 21.1C9.5 14.9 18 6.5 18 6.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M18 23.8V15.2M18 15.2L14.8 18.4M18 15.2L21.2 18.4"
        stroke="var(--brand)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="24.2" r="1.5" fill="var(--brand)" />
    </svg>
  );
}
