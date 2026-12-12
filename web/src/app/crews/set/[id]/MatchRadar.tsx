// Waiting for a crew, drawn as a radar: a sweeping beam and sonar rings from "Tu", the closest matches on a near,
// glowing orbit with their % in common, everyone else drifting the other way on the outer orbit.
import { Avatar, userAvatar } from "../../ui";

type Dot = { id: string; name: string; pct?: number };

function Ring({ dots, radius, seconds, reverse, near }: { dots: Dot[]; radius: number; seconds: number; reverse?: boolean; near?: boolean }) {
  const spin = { animationDuration: `${seconds}s`, animationDirection: reverse ? "reverse" : "normal" } as const;
  const keep = { animationDuration: `${seconds}s`, animationDirection: reverse ? "normal" : "reverse" } as const;
  return (
    <span className="absolute inset-0 animate-orbit" style={spin}>
      {dots.map((d, i) => {
        const deg = (360 / dots.length) * i + (near ? 30 : 0);
        return (
          <span key={d.id} className="absolute top-1/2 left-1/2" style={{ transform: `rotate(${deg}deg) translate(${radius}px) rotate(${-deg}deg)` }}>
            <span className="block -translate-x-1/2 -translate-y-1/2">
              <span className="block animate-orbit" style={keep}>
                <span className="relative block animate-pop" style={{ animationDelay: `${i * 140}ms` }}>
                  <Avatar name={d.name} image={userAvatar(d.id)} size={near ? "size-12" : "size-9"}
                    className={near ? "shadow-[0_0_24px_4px_#ff93d966] ring-2 ring-white" : "opacity-60 grayscale-[40%] ring-2 ring-white"} />
                  {d.pct !== undefined && (
                    <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black px-1.5 text-[11px] font-bold text-pink ring-1 ring-pink/60">{d.pct}%</span>
                  )}
                </span>
              </span>
            </span>
          </span>
        );
      })}
    </span>
  );
}

export default function MatchRadar({ near, far }: { near: Dot[]; far: Dot[] }) {
  return (
    <div className="relative mx-auto my-6 grid size-72 place-items-center" aria-hidden>
      <span className="absolute inset-0 rounded-full border border-lilac/20" />
      <span className="absolute inset-[64px] rounded-full border border-dashed border-pink/30" />
      <span className="absolute inset-0 animate-orbit rounded-full [background:conic-gradient(from_0deg,transparent_0deg,transparent_290deg,#9b85e655_345deg,#ff93d9aa_360deg)] [mask:radial-gradient(circle,#000_0,#000_70%,transparent_71%)]"
        style={{ animationDuration: "3.2s" }} />
      {[0, 1, 2].map(i => <span key={i} className="absolute size-24 animate-ripple rounded-full border-2 border-pink/70" style={{ animationDelay: `${i * 0.9}s` }} />)}
      {/* keyed on who's in it: a newcomer's counter-spin must restart together with its ring, or the faces tilt */}
      <Ring key={far.map(d => d.id).join()} dots={far} radius={128} seconds={40} reverse />
      <Ring key={near.map(d => d.id).join()} dots={near} radius={76} seconds={16} near />
      <span className="relative z-10 grid size-20 animate-glow place-items-center rounded-full bg-pink text-lg font-bold text-black">Tu</span>
    </div>
  );
}

// Found a crew: a one-off burst of confetti from behind the crew's avatars.
const COLORS = ["#ff93d9", "#9b85e6", "#bfe0fa", "#8bc34a", "#f264c1"];
export function Burst() {
  return (
    <span className="pointer-events-none absolute top-1/2 left-1/2 z-10" aria-hidden>
      <span className="absolute -top-16 -left-16 size-32 animate-flash rounded-full border-4 border-pink" />
      {Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * 2 * Math.PI, d = 80 + (i % 4) * 28;
        return (
          <span key={i} className="absolute size-2.5 animate-burst rounded-[3px]"
            style={{ background: COLORS[i % COLORS.length], "--x": `${Math.cos(a) * d}px`, "--y": `${Math.sin(a) * d}px`, "--r": `${i * 47}deg`, animationDelay: `${(i % 3) * 60}ms` } as React.CSSProperties} />
        );
      })}
    </span>
  );
}
