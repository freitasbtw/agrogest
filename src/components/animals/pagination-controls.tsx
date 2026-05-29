import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

import { tablePageSize } from "./constants"
import { getPageCount, pageTokens } from "./helpers"

export function PaginationControls({
  currentPage,
  onPageChange,
  totalItems,
}: {
  currentPage: number
  onPageChange: (page: number) => void
  totalItems: number
}) {
  const totalPages = getPageCount(totalItems)

  if (totalPages <= 1) {
    return null
  }

  const firstVisible = (currentPage - 1) * tablePageSize + 1
  const lastVisible = Math.min(currentPage * tablePageSize, totalItems)

  function changePage(page: number) {
    onPageChange(Math.min(Math.max(page, 1), totalPages))
  }

  function handlePageClick(
    event: React.MouseEvent<HTMLAnchorElement>,
    page: number
  ) {
    event.preventDefault()
    changePage(page)
  }

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t pt-4 sm:flex-row">
      <span className="text-sm text-muted-foreground">
        Exibindo {firstVisible}-{lastVisible} de {totalItems}
      </span>
      <Pagination className="mx-0 w-auto">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              aria-disabled={currentPage === 1}
              className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
              href="#"
              onClick={(event) => handlePageClick(event, currentPage - 1)}
              text="Anterior"
            />
          </PaginationItem>
          {pageTokens(currentPage, totalPages).map((page, index) => (
            <PaginationItem key={`${page}-${index}`}>
              {page === "ellipsis" ? (
                <PaginationEllipsis />
              ) : (
                <PaginationLink
                  href="#"
                  isActive={page === currentPage}
                  onClick={(event) => handlePageClick(event, page)}
                >
                  {page}
                </PaginationLink>
              )}
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext
              aria-disabled={currentPage === totalPages}
              className={
                currentPage === totalPages ? "pointer-events-none opacity-50" : ""
              }
              href="#"
              onClick={(event) => handlePageClick(event, currentPage + 1)}
              text="Proxima"
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}
