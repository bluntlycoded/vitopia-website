import type { ReactNode } from "react";

/** The social pages' marks, drawn for this site: one gold line, with the cut corners of Maya's cards and buttons. The colour comes from the text around them. */
const Mark = ({ children }: { children: ReactNode }) => <svg className="my-soc" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" aria-hidden focusable="false">{children}</svg>;
export const SOCIAL_ICONS: Record<string, ReactNode> = {
  Instagram: <Mark><path d="M7.5 3h9L21 7.5v9L16.5 21h-9L3 16.5v-9Z" /><path d="M10.2 7.8h3.6l2.4 2.4v3.6l-2.4 2.4h-3.6l-2.4-2.4v-3.6Z" /><path d="m17.2 5.3 1.5 1.5-1.5 1.5-1.5-1.5Z" fill="currentColor" stroke="none" /></Mark>,
  Facebook: <Mark><path d="M17.5 4.3h-3.7L10.5 7.6V21M6.5 12h9.7" strokeWidth="3.2" /></Mark>,
  LinkedIn: <Mark><path d="M5.2 9.5V20M11 20V9.5M11 13.3l2.7-2.7h2.9l2.7 2.7V20" strokeWidth="3" /><path d="m5.2 2.7 2.2 2.2-2.2 2.2L3 4.9Z" fill="currentColor" stroke="none" /></Mark>,
  X: <Mark><path d="M4 4h4.3L20 20h-4.3Z" /><path d="m19.3 4-5.7 6.3M10.4 13.7 4.7 20" /></Mark>,
  YouTube: <Mark><path d="M5.5 5h13L22 8.5v7L18.5 19h-13L2 15.5v-7Z" /><path d="m10 8.7 5.6 3.3-5.6 3.3Z" fill="currentColor" stroke="none" /></Mark>,
};
