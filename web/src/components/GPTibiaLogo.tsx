import { cn } from "@/lib/utils";

interface GPTibiaLogoProps {
  markOnly?: boolean;
  compact?: boolean;
  className?: string;
}

/** Custom Tibian heater-shield and rune-compass geometric emblem + wordmark. */
export function GPTibiaLogo({ markOnly = false, compact = false, className }: GPTibiaLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={cn("shrink-0", compact ? "h-6 w-6" : "h-8 w-8")}
      >
        <rect width="32" height="32" rx="7" fill="#141311" />
        <rect
          x="0.75"
          y="0.75"
          width="30.5"
          height="30.5"
          rx="6.25"
          stroke="#d99b38"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <path
          d="M8.5 7.5H23.5V15.2C23.5 20.6 19.6 24.1 16 25.5C12.4 24.1 8.5 20.6 8.5 15.2V7.5Z"
          fill="#1b1916"
          stroke="#d99b38"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M16 10.75L19.75 15.5L16 20.25L12.25 15.5L16 10.75Z"
          fill="#d99b38"
          fillOpacity="0.2"
          stroke="#ede9e0"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M16 10.75V20.25M12.25 15.5H19.75" stroke="#d99b38" strokeWidth="1.25" />
      </svg>

      {!markOnly && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              "font-display font-semibold tracking-tight text-foreground",
              compact ? "text-sm" : "text-base"
            )}
          >
            GPTibia
          </span>
          {!compact && (
            <span className="mt-1 text-[11px] text-muted-foreground">Oráculo tático</span>
          )}
        </div>
      )}
    </div>
  );
}
