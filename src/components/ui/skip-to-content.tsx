import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface SkipToContentProps extends React.HTMLAttributes<HTMLAnchorElement> {
  href?: string;
}

export function SkipToContent({ className, href = "#main-content", ...props }: SkipToContentProps) {
  return (
    <Button
      asChild
      variant="outline"
      className={cn(
        "absolute left-4 top-4 z-[100] -translate-y-[150%] transition-transform focus:translate-y-0",
        className
      )}
    >
      <a href={href} {...props}>
        Skip to content
      </a>
    </Button>
  );
}
