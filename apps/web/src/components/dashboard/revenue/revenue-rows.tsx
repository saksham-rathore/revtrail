import { formatInteger, formatMoney } from "@/components/dashboard/sources/format";
import type { BarItem } from "@/components/dashboard/ui";
import { SourceIcon } from "@/components/dashboard/ui";

export function sourceRow(
  source: { channel: string; referrer: string; revenue: number; payingCustomers: number },
  max: number,
  currency: string | null,
): BarItem {
  const hasReferrer = source.referrer !== "Direct" && source.channel !== "Unattributed";
  return {
    key: `${source.channel}:${source.referrer}`,
    label: hasReferrer ? source.referrer : source.channel,
    sub: hasReferrer
      ? source.channel
      : source.channel === "Unattributed"
        ? "No matching visit"
        : "No referrer",
    icon: (
      <SourceIcon
        source={hasReferrer ? source.referrer : source.channel}
        host={hasReferrer ? source.referrer : null}
        compact
      />
    ),
    share: max > 0 ? Math.max(0, source.revenue) / max : 0,
    cells: [formatMoney(source.revenue, currency), formatInteger(source.payingCustomers)],
  };
}
