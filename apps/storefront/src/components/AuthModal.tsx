import { useState, type FormEvent } from "react"
import { useAuth } from "../contexts/AuthContext"

interface AuthModalProps {
  open: boolean
  onClose: () => void
  onSuccess?: () => void
  hint?: string
}

export function AuthModal({ open, onClose, onSuccess, hint }: AuthModalProps) {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<"login" | "register">("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      if (mode === "login") {
        await login(email, password)
      } else {
        await register({
          email,
          password,
          first_name: firstName || "Kobo",
          last_name: lastName || "Member",
        })
      }
      onClose()
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "认证失败，请重试")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-surface border border-hairline rounded p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
          <div>
            <div className="font-mono text-[10px] text-cyan-400 tracking-widest uppercase">
              KOBO ARCHIVE // MEMBER ACCESS
            </div>
            <h2 className="font-display text-xl font-bold text-bone mt-1">
              {mode === "login" ? "会员登录" : "创建会员账号"}
            </h2>
          </div>
          <button
            className="text-ash hover:text-bone p-1 min-w-[36px] min-h-[36px] flex items-center justify-center rounded border border-transparent hover:border-hairline"
            onClick={onClose}
            type="button"
            aria-label="关闭弹窗"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {hint && (
          <div className="px-3 py-2 bg-surface-elevated border border-cyan-500/30 rounded font-mono text-[11px] text-cyan-300">
            {hint}
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5 bg-obsidian p-1 rounded border border-hairline font-mono text-xs">
          <button
            className={
              mode === "login"
                ? "py-2 rounded bg-surface-elevated text-bone font-bold"
                : "py-2 rounded text-ash hover:text-bone"
            }
            onClick={() => {
              setMode("login")
              setError(null)
            }}
            type="button"
          >
            登录 (SIGN IN)
          </button>
          <button
            className={
              mode === "register"
                ? "py-2 rounded bg-surface-elevated text-bone font-bold"
                : "py-2 rounded text-ash hover:text-bone"
            }
            onClick={() => {
              setMode("register")
              setError(null)
            }}
            type="button"
          >
            注册 (REGISTER)
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {mode === "register" && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-mono text-[10px] text-ash uppercase tracking-wider">
                  名 / First Name
                </span>
                <input
                  className="w-full bg-obsidian border border-hairline rounded px-3 py-2.5 text-sm text-bone focus:border-cyan-400 focus:ring-0"
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Wei"
                  required
                  type="text"
                  value={firstName}
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] text-ash uppercase tracking-wider">
                  姓 / Last Name
                </span>
                <input
                  className="w-full bg-obsidian border border-hairline rounded px-3 py-2.5 text-sm text-bone focus:border-cyan-400 focus:ring-0"
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Lin"
                  required
                  type="text"
                  value={lastName}
                />
              </label>
            </div>
          )}

          <label className="block space-y-1">
            <span className="font-mono text-[10px] text-ash uppercase tracking-wider">
              电子邮箱 / Email
            </span>
            <input
              autoComplete="email"
              className="w-full bg-obsidian border border-hairline rounded px-3 py-2.5 text-sm text-bone focus:border-cyan-400 focus:ring-0"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="collector@example.com"
              required
              type="email"
              value={email}
            />
          </label>

          <label className="block space-y-1">
            <span className="font-mono text-[10px] text-ash uppercase tracking-wider">
              密码 / Password
            </span>
            <input
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="w-full bg-obsidian border border-hairline rounded px-3 py-2.5 text-sm text-bone focus:border-cyan-400 focus:ring-0"
              minLength={6}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少 6 位字符"
              required
              type="password"
              value={password}
            />
          </label>

          {error && (
            <div className="p-3 bg-rose-950/30 border border-rose-500/50 rounded font-mono text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            className="w-full py-3 min-h-[46px] bg-vermilion hover:bg-[#d8573c] text-bone font-display font-bold text-sm uppercase tracking-wider rounded transition-transform active:translate-y-[1px] disabled:opacity-50"
            disabled={submitting}
            type="submit"
          >
            {submitting
              ? "处理中..."
              : mode === "login"
                ? "登录账号 (SIGN IN)"
                : "完成注册并登录 (CREATE ACCOUNT)"}
          </button>
        </form>
      </div>
    </div>
  )
}
