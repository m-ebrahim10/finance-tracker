import prisma from "@/lib/prisma";
import SettingsForm from "@/components/SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await prisma.settings.findUnique({ where: { id: "default" } });
  return (
    <SettingsForm
      initialMode={settings?.classificationMode || "hybrid"}
      hasApiKey={Boolean(settings?.openaiApiKey)}
    />
  );
}
