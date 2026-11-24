import Dialog from "@/components/common/Dialog/Dialog";

export default function Drawer({ title, onClose, busy = false, children }) {
  return <Dialog variant="drawer" title={title} onClose={onClose} busy={busy}>{children}</Dialog>;
}
