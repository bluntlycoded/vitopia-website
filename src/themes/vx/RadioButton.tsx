"use client";
/** Opens VITopia Radio, which lives on the home page: from another page it goes there first (Stage.tsx). */
export function RadioButton({ text = false }: { text?: boolean }) {
  const open = () => window.__vx?.radio();
  return text ? <button type="button" className="menu-radio" data-close-menu onClick={open}>VITopia Radio</button>
    : <button type="button" className="my-radio" aria-label="VITopia Radio" title="VITopia Radio" onClick={open}><i /><i /><i /><i /></button>;
}
