// One engine, two apps. NIBIRU Squad lives inside the NIBIRU app (its account, tickets and festivals); Squads is the
// same engine on its own, for any party or live event. Matching, safety, chat and the organizer screens are shared;
// a brand only changes the shell (name, logo, accent, links to a host app) and which festival row the data comes from.
// Chosen on "/" (and by the NIBIRU app mock itself), kept in the "brand" cookie. No cookie: NIBIRU, as before.
import { cookies } from "next/headers";
import { cache } from "react";

export const BRANDS = {
  nibiru: {
    key: "nibiru", name: "NIBIRU Squad", description: "Găsește-ți squad-ul la NIBIRU",
    // A host app around Crews: its bottom bar, "back to the app", buying tickets, other NIBIRU events.
    hosted: true, home: "/app/index.html#home", after: "După festival",
    codes: "NIB-RAP, NIB-TRAP, NIB-1001 până la NIB-1010, NIB-17 (17 ani)", sample: "NIB-1001",
  },
  squads: {
    key: "squads", name: "Squads", description: "Nu mai merge singur: squad-uri mici și sigure la orice petrecere sau eveniment live",
    hosted: false, home: "/", after: "După eveniment",
    codes: "SQD-1001 până la SQD-1010, SQD-17 (17 ani)", sample: "SQD-1001",
  },
} as const;

export type Brand = (typeof BRANDS)[keyof typeof BRANDS];
export const isBrand = (b: unknown): b is keyof typeof BRANDS => b === "nibiru" || b === "squads";

export const getBrand = cache(async (): Promise<Brand> => {
  const b = (await cookies()).get("brand")?.value;
  return BRANDS[isBrand(b) ? b : "nibiru"];
});
