"use client";

import dynamic from "next/dynamic";

const History = dynamic(
  () => import("@/components/History").then((m) => ({ default: m.History })),
  { ssr: false, loading: () => null },
);

export default function Page() {
  return <History />;
}
