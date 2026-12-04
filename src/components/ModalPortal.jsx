import { createPortal } from 'react-dom';

/**
 * Renders modal overlays directly into document.body so parent spacing
 * (space-y-*), transforms, or overflow-hidden never clip or offset the backdrop.
 */
export default function ModalPortal({ children }) {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}
