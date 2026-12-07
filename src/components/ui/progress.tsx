import * as React from "react";
import { cn } from "@/lib/utils";

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  color?: string;
  indicatorClassName?: string;
}

function Progress({ value, color, className, indicatorClassName, ...props }: ProgressProps) {
  const safe = Math.max(0, Math.min(value, 100));
  return (
    <div
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-white/[0.06]",
        className
      )}
      {...props}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-500", indicatorClassName)}
        style={{
          width: `${safe}%`,
          backgroundColor: color ?? "#00C087",
        }}
      />
    </div>
  );
}

export { Progress };
