import { getBrand } from "@/lib/brand";
import { BottomNav } from "./shell";
import OfflineSupport from "./OfflineSupport";
import PhoneFrame from "./PhoneFrame";

export default async function CrewsLayout({ children }: LayoutProps<"/crews">) {
  return (
    <PhoneFrame brand={(await getBrand()).key}>
      {/* Runs before paint: a desktop window (not the phone iframe itself) hides the page until the phone frame takes over. */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            "var c=document.documentElement.classList;if(self!==top)c.add('in-phone');else if(innerWidth>500)c.add('framed')",
        }}
      />
      <div className="mx-auto max-w-[430px] px-4 md:max-w-[600px] lg:max-w-6xl lg:px-8">
        {children}
        <BottomNav />
        <OfflineSupport />
      </div>
    </PhoneFrame>
  );
}
