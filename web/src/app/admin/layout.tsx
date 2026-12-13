import Link from "next/link";
import { resetDemo } from "./actions";

// Organizer screens. /admin/* is behind ADMIN_PASSWORD (see src/proxy.ts); data is read on the server only.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <header className="mb-6 flex flex-wrap items-center gap-3">
        <img src="/app/assets/logo.png" alt="NIBIRU" className="size-8" />
        <h1 className="mr-auto text-xl font-bold">Squad · Organizatori</h1>
        <Link href="/admin/security" className="rounded-full border border-[#444] px-4 py-2 text-sm">Securitate</Link>
        <Link href="/admin/fans" className="rounded-full border border-[#444] px-4 py-2 text-sm">Fani</Link>
        <Link href="/admin/stats" className="rounded-full border border-[#444] px-4 py-2 text-sm">Statistici</Link>
        <form action={resetDemo}><button className="rounded-full bg-bad-bg px-4 py-2 text-sm text-bad">Resetează demo</button></form>
      </header>
      {children}
    </div>
  );
}
