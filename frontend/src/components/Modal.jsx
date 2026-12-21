export default function Modal({ isOpen, onClose, children, className }) {
  if (!isOpen) return null;
  return (
    <div className={`modal-backdrop ${className || ''}`} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}