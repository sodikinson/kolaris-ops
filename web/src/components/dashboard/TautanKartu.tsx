import { ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function TautanKartu({
  href,
  label,
}: {
  href: string
  label: string
}) {
  return (
    <Button
      asChild
      variant="ghost"
      size="icon-sm"
      className="text-muted-foreground"
    >
      <a href={href} aria-label={label} title={label}>
        <ArrowUpRight aria-hidden="true" />
      </a>
    </Button>
  )
}
