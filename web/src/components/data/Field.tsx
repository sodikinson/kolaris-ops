import { useId, type ReactNode } from "react"
import { CircleAlert } from "lucide-react"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

export type FieldControlProps = {
  id: string
  "aria-describedby"?: string
  "aria-invalid"?: true
}

export type FieldProps = {
  label: string
  hint?: string
  error?: string
  className?: string
  children: (control: FieldControlProps) => ReactNode
}

export function Field({ label, hint, error, className, children }: FieldProps) {
  const id = useId()
  const messageId = `${id}-pesan`
  const hasMessage = Boolean(error || hint)

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="text-small font-medium">
        {label}
      </Label>
      {children({
        id,
        "aria-describedby": hasMessage ? messageId : undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {error ? (
        <p
          id={messageId}
          className="flex items-center gap-1.5 text-small text-destructive"
        >
          <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-small text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
