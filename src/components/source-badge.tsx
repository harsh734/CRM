import { getLeadSourceBadgeClass, getLeadSourceLabel } from "@/lib/constants";

export function SourceBadge({ source }: { source: string }) {
  return <span className={getLeadSourceBadgeClass(source)}>{getLeadSourceLabel(source)}</span>;
}
