import type * as React from "react";
import { cn } from "@/lib/utils";

type LabelProps = Omit<React.ComponentProps<"label">, "htmlFor"> & { htmlFor: string };

export function Label({ className, htmlFor, ...props }: LabelProps) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: htmlFor is required and points to the input at the call site.
    <label
      htmlFor={htmlFor}
      className={cn("text-sm font-medium leading-none", className)}
      {...props}
    />
  );
}
