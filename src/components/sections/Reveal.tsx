import type { ReactNode } from "react";

/** Keep primary content visible in the initial HTML, even without JavaScript.
 * Retain the wrapper and optional delay prop for existing call sites.
 */
export function Reveal({ children, className }: { children: ReactNode; delay?: number; className?: string }) {
  return <div className={className}>{children}</div>;
}
