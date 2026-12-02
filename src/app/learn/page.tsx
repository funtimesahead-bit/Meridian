import type { Metadata } from "next";
import { LearnCards } from "@/components/LearnCards";

export const metadata: Metadata = { title: "Learn" };

export default function LearnPage() {
  return (
    <main className="page">
      <div className="page-head">
        <p className="page-head__eyebrow">Explore</p>
        <h1>Learn</h1>
        <p>Interactive maps and flashcards. Nothing is scored.</p>
      </div>

      <LearnCards />
    </main>
  );
}
