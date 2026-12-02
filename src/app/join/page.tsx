import { Suspense } from "react";
import { JoinStory } from "@/components/JoinStory";

export const metadata = {
  title: "Join Doppel — Find Your Audio Twin",
  description:
    "Paste your Spotify Wrapped 2026 Audio Twin link or drop a screenshot to start matching.",
};

export default function JoinPage() {
  return (
    <Suspense
      fallback={
        <div className="container" style={{ padding: "80px 20px", textAlign: "center" }}>
          Loading Wrapped story…
        </div>
      }
    >
      <JoinStory />
    </Suspense>
  );
}
