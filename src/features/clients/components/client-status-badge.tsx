import { Badge } from "@/components/ui/badge";

import { CLIENT_STATUS_LABELS, type ClientStatus } from "../schema";

const VARIANTS = { lead: "outline", active: "default", inactive: "secondary" } as const;

export function ClientStatusBadge({ status }: { status: ClientStatus }) {
  return <Badge variant={VARIANTS[status]}>{CLIENT_STATUS_LABELS[status]}</Badge>;
}
