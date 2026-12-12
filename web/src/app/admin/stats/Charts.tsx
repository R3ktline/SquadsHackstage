"use client";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const PINK = "#f2a7d8", AXIS = { fill: "#bbb", fontSize: 12 }, GRID = "#2a2a2a";
const tooltip = { contentStyle: { background: "#141414", border: "1px solid #333", borderRadius: 12 }, cursor: { fill: "#ffffff10" } };

function Panel({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="card mb-4">
      <h3 className="font-bold">{title}</h3>
      <p className="mb-3 text-xs text-muted">{note}</p>
      {children}
    </section>
  );
}

export default function Charts({ topArtists, byDay, crewsByStage }: {
  topArtists: { name: string; fans: number }[]; byDay: { day: string; share: number }[]; crewsByStage: { stage: string; crews: number }[];
}) {
  return (
    <>
      <Panel title="Top artiști printre fanii solo" note="Câți fani solo au ales fiecare artist">
        <ResponsiveContainer width="100%" height={36 * topArtists.length + 20}>
          <BarChart data={topArtists} layout="vertical" margin={{ left: 8, right: 36 }}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="name" width={150} tick={AXIS} axisLine={false} tickLine={false} />
            <Tooltip {...tooltip} formatter={v => [`${v} fani`, ""]} />
            <Bar dataKey="fans" fill={PINK} radius={[0, 6, 6, 0]}><LabelList dataKey="fans" position="right" fill="#ddd" fontSize={12} /></Bar>
          </BarChart>
        </ResponsiveContainer>
      </Panel>
      <div className="grid gap-4 sm:grid-cols-2">
        <Panel title="Fani solo pe zile" note="% din fanii solo care cer un squad în ziua respectivă">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={byDay} margin={{ top: 20 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="day" tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis hide domain={[0, 100]} />
              <Tooltip {...tooltip} formatter={v => [`${v}%`, ""]} />
              <Bar dataKey="share" fill={PINK} radius={[6, 6, 0, 0]}><LabelList dataKey="share" position="top" fill="#ddd" fontSize={12} formatter={v => `${v}%`} /></Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="Squad-uri pe scenă" note="Numărul de squad-uri formate la fiecare scenă">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={crewsByStage} margin={{ top: 20 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="stage" tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip {...tooltip} formatter={v => [`${v} squad-uri`, ""]} />
              <Bar dataKey="crews" fill="#bfe0fa" radius={[6, 6, 0, 0]}><LabelList dataKey="crews" position="top" fill="#ddd" fontSize={12} /></Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </>
  );
}
