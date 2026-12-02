import type { Metadata } from "next";
import { ExpeditionCard } from "@/components/ExpeditionCard";
import { OutlineCard } from "@/components/OutlineCard";
import { UnfurlCard } from "@/components/UnfurlCard";
import { DossierCard } from "@/components/DossierCard";

export const metadata: Metadata = { title: "Dailies" };

export default function DailiesPage() {
  return (
    <main className="page">
      <div className="page-head">
        <p className="page-head__eyebrow">New every day</p>
        <h1>Dailies</h1>
        <p>A new puzzle every day, the same for everyone.</p>
      </div>

      <div className="card-grid">
        <OutlineCard />
        <ExpeditionCard />
        <UnfurlCard />
        <DossierCard />
      </div>
    </main>
  );
}
