import { Suspense } from "react";
import { RadarDashboard } from "@/components/RadarDashboard";

export const metadata = {
  title: "My Twin Radar — Doppel",
  description: "Your private Audio Twin matches and mutual contact reveal dashboard.",
  robots: { index: false, follow: false },
};

async function RadarLoader({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <RadarDashboard token={token} />;
}

export default function MyRadarPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="container" style={{ padding: "80px 20px", textAlign: "center" }}>
          Opening your private twin radar…
        </div>
      }
    >
      <RadarLoader params={params} />
    </Suspense>
  );
}
