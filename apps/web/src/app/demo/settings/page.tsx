import { DemoInstallPreview } from "@/components/dashboard/demo-install-preview";
import { SettingsStack } from "@/components/dashboard/ui";

export default function DemoSettingsPage() {
  return (
    <div style={{ maxWidth: 860 }}>
      <SettingsStack>
        <DemoInstallPreview />
      </SettingsStack>
    </div>
  );
}
