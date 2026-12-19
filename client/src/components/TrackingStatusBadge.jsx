import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Send,
  FileText,
  XCircle,
} from "lucide-react";

const STATUS_META = {
  draft: {
    label: "Draft",
    className: "tracking-badge-draft",
    icon: FileText,
  },
  sent: {
    label: "Sent",
    className: "tracking-badge-pending",
    icon: Send,
  },
  paid: {
    label: "Paid",
    className: "tracking-badge-paid",
    icon: CheckCircle2,
  },
  partially_paid: {
    label: "Partially Paid",
    className: "tracking-badge-pending",
    icon: Clock,
  },
  overdue: {
    label: "Overdue",
    className: "tracking-badge-overdue",
    icon: AlertTriangle,
  },
  cancelled: {
    label: "Cancelled",
    className: "tracking-badge-cancelled",
    icon: XCircle,
  },
};

function TrackingStatusBadge({ status }) {
  const key = String(status || "draft").toLowerCase();
  const meta = STATUS_META[key] || STATUS_META.draft;
  const Icon = meta.icon;

  return (
    <span className={`tracking-status-badge ${meta.className}`}>
      <Icon size={14} />
      <span>{meta.label}</span>
    </span>
  );
}

export default TrackingStatusBadge;
