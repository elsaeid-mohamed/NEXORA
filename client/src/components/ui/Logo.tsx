interface LogoProps {
  variant?: 'dark' | 'light';
  showSlogan?: boolean;
  className?: string;
}

export function Logo({ variant = 'dark', showSlogan = false, className = '' }: LogoProps) {
  const isDark = variant === 'dark';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="28"
          height="28"
          rx="6"
          fill={isDark ? '#09090B' : '#FFFFFF'}
        />
        <path
          d="M10 22V10H13.1L18.9 18.2V10H22V22H18.9L13.1 13.8V22H10Z"
          fill={isDark ? '#FFFFFF' : '#09090B'}
        />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display text-lg font-bold tracking-[0.18em] ${
            isDark ? 'text-zinc-950' : 'text-white'
          }`}
        >
          NEXORA
        </span>
        {showSlogan && (
          <span
            className={`text-[9px] uppercase tracking-[0.22em] mt-1 ${
              isDark ? 'text-zinc-500' : 'text-zinc-400'
            }`}
          >
            Shop Beyond Expectations
          </span>
        )}
      </div>
    </div>
  );
}
