import type { Metadata } from "next";
import { Results } from "./Results";

export const metadata: Metadata = { title: "Your results", robots: { index: false } };

export default function ResultsPage() {
  return <Results />;
}
