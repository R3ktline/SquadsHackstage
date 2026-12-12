"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";

// Back goes where you actually came from; the screen's fixed `href` only when there is nothing to go back to
// (a page opened straight from a link or a reload in a new tab). `fixed`: always `href` (a found squad goes back to
// the fan's squads, not to the lineup they asked from).
export default function BackButton({ href, fixed, children, className }: { href: string; fixed?: boolean; children: React.ReactNode; className: string }) {
  const router = useRouter();
  return (
    <Link href={href} aria-label="Înapoi" className={className}
      onClick={e => { if (!fixed && history.length > 1) { e.preventDefault(); router.back(); } }}>
      {children}
    </Link>
  );
}
