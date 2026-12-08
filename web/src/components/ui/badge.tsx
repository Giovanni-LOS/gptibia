import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums transition-colors",
  {
    variants: {
      variant: {
        default: "border-border bg-card-raised text-muted-foreground",
        accent: "border-[rgba(217,155,56,0.28)] bg-[rgba(217,155,56,0.12)] text-accent",
        success: "border-[rgba(76,195,138,0.28)] bg-[rgba(76,195,138,0.1)] text-success",
        danger: "border-[rgba(229,72,77,0.28)] bg-[rgba(229,72,77,0.1)] text-danger",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
