import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { IconButton } from "./button";

/** Páginas mostradas: a primeira, a última e duas em volta da atual. */
function visiblePages(page: number, totalPages: number): (number | "gap")[] {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages]
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  for (const value of sorted) {
    const previous = result.at(-1);
    if (typeof previous === "number" && value - previous > 1) result.push("gap");
    result.push(value);
  }
  return result;
}

/** Navegação entre páginas; some quando há uma página só. */
export function Pagination({
  page,
  totalPages,
  onChange,
  disabled = false,
  className,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Paginação" className={cn("flex items-center justify-center gap-1", className)}>
      <IconButton
        aria-label="Página anterior"
        size="sm"
        variant="ghost"
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft className="size-4" />
      </IconButton>
      {visiblePages(page, totalPages).map((value, index) =>
        value === "gap" ? (
          <span key={`gap-${index}`} className="px-1 text-sm text-muted-foreground">
            …
          </span>
        ) : (
          <IconButton
            key={value}
            aria-label={`Página ${value}`}
            aria-current={value === page ? "page" : undefined}
            size="sm"
            variant={value === page ? "primary" : "ghost"}
            disabled={disabled}
            onClick={() => value !== page && onChange(value)}
            className="tabular-nums"
          >
            {value}
          </IconButton>
        ),
      )}
      <IconButton
        aria-label="Próxima página"
        size="sm"
        variant="ghost"
        disabled={disabled || page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight className="size-4" />
      </IconButton>
    </nav>
  );
}
