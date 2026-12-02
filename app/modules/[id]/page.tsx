import { MODULES } from "@/data/modules";
import ModuleView from "./ModuleView";

export function generateStaticParams() {
  return MODULES.map((m) => ({ id: m.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ModuleView id={id} />;
}
