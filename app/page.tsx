"use client";

import dynamic from "next/dynamic";

const Playground = dynamic(
  () => import("@/components/Playground").then((m) => ({ default: m.Playground })),
  { ssr: false, loading: () => null },
);

export default function Page() {
  return <Playground />;
}
