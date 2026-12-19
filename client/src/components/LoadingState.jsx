import { Loader2 } from "lucide-react";

function LoadingState({ message = "Loading..." }) {
  return (
    <div className="ui-loading-state" role="status" aria-live="polite">
      <Loader2 size={24} className="ui-spin" />
      <span>{message}</span>
    </div>
  );
}

export default LoadingState;
