import Dialog from "../Dialog/Dialog.jsx";

export default function Drawer({ title, onClose, busy = false, children }) {
  return <Dialog variant="drawer" title={title} onClose={onClose} busy={busy}>{children}</Dialog>;
}
