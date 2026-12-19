import type { ReactNode } from "react";
import "./talent.css";

/** Hayyak Talent pages share their own stylesheet; the layout adds no markup. */
export default function TalentLayout({ children }: { children: ReactNode }) {
  return children;
}
