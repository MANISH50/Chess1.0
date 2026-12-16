export interface ConfirmDialogProps {
  message: string;
  yesLabel?: string;
  noLabel?: string;
  onYes: () => void;
  onNo: () => void;
}

export function ConfirmDialog({ message, yesLabel = 'Yes', noLabel = 'No', onYes, onNo }: ConfirmDialogProps) {
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-label={message}>
        <p>{message}</p>
        <div className="modal-actions">
          <button type="button" className="btn primary" onClick={onYes}>
            {yesLabel}
          </button>
          <button type="button" className="btn" onClick={onNo}>
            {noLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
