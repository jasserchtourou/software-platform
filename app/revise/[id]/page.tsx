import { MODULES } from "@/data/modules";
import LessonPlayer from "@/components/LessonPlayer";

export function generateStaticParams() {
  return MODULES.filter((m) => m.id !== "m16").map((m) => ({ id: m.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LessonPlayer id={id} mode="revision" />;
}
