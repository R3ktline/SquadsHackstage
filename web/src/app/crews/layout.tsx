import { BottomNav } from "./ui";
import OfflineSupport from "./OfflineSupport";

export default function CrewsLayout({ children }: LayoutProps<"/crews">) {
  return (
    <div className="mx-auto min-h-dvh max-w-[430px] px-4 pb-28">
      {children}
      <BottomNav />
      <OfflineSupport />
    </div>
  );
}
