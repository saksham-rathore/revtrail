import { formatInteger, formatMoney } from "@/components/dashboard/sources/format";
import type { BarItem } from "@/components/dashboard/ui";
import { SourceIcon } from "@/components/dashboard/ui";

export function sourceRow(
  source: { channel: string; referrer: string; revenue: number; payingCustomers: number },
  max: number,
  currency: string | null,
): BarItem {
  const direct = source.referrer === "Direct";
  return {
    key: `${source.channel}:${source.referrer}`,
    label: direct ? source.channel : source.referrer,
    sub: direct ? "no referrer" : source.channel,
    icon: (
      <SourceIcon
        source={direct ? source.channel : source.referrer}
        host={direct ? null : source.referrer}
        compact
      />
    ),
    share: max > 0 ? Math.max(0, source.revenue) / max : 0,
    cells: [formatMoney(source.revenue, currency), formatInteger(source.payingCustomers)],
  };
}
