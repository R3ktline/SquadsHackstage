import { BottomNav } from "./ui";
import OfflineSupport from "./OfflineSupport";

export default function CrewsLayout({ children }: LayoutProps<"/crews">) {
  return (
    <div className="mx-auto max-w-[430px] px-4 md:max-w-[600px] lg:max-w-6xl lg:px-8">
      {children}
      <BottomNav />
      <OfflineSupport />
    </div>
  );
}
