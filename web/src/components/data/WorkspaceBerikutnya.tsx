import { Notice, type NoticeProps } from "./Notice"

export function WorkspaceBerikutnya({
  workspace,
  ...props
}: { workspace: string } & Omit<NoticeProps, "tone" | "title" | "children">) {
  return (
    <Notice tone="warning" title="Workspace hasil restore dipakai saat start berikutnya" {...props}>
      <span className="font-mono break-all">{workspace}</span> dipakai bila aplikasi dimulai
      tanpa <code className="font-mono">--workspace</code> atau{" "}
      <code className="font-mono">KOLARIS_WORKSPACE</code>. Hentikan server (Ctrl+C di
      terminal), lalu jalankan <code className="font-mono">./mulai.sh</code> lagi. Workspace
      yang sedang berjalan tidak diubah dan tidak dihapus.
    </Notice>
  )
}
