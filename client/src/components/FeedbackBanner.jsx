import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const TONE_ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

function FeedbackBanner({ type = "info", message, onDismiss }) {
  if (!message) return null;
  const Icon = TONE_ICONS[type] || Info;

  return (
    <div className={`ui-banner ui-banner-${type}`} role="status">
      <div className="ui-banner-content">
        <Icon size={17} />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          className="ui-banner-close"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export default FeedbackBanner;
