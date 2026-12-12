"use client";
import { useFormStatus } from "react-dom";

// Primary form button that shows it is working, so a tap never looks ignored.
// confirm: asks first, for actions that can't be undone.
export default function SubmitButton({ children, pendingLabel, className = "btn", disabled, confirm }: {
  children: React.ReactNode; pendingLabel: string; className?: string; disabled?: boolean; confirm?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending || disabled} aria-busy={pending}
      onClick={e => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>
      {pending ? (<><span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />{pendingLabel}</>) : children}
    </button>
  );
}
