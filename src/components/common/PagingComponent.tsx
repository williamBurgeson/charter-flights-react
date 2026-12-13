type Props = {
  pageIndex: number
  pageSize: number
  totalCount: number
  onPageChange: (pageIndex: number) => void
}

export default function PagingComponent({ pageIndex, pageSize, totalCount, onPageChange }: Props) {
  if (totalCount === 0 || pageSize <= 0) {
    return null
  }

  const totalPages = Math.ceil(totalCount / pageSize)
  const prevDisabled = pageIndex <= 0
  const nextDisabled = pageIndex >= totalPages - 1

  const start = pageIndex * pageSize + 1
  const end = Math.min(start + pageSize - 1, totalCount)

  return (
    <div className="pagination">
      <span
        role="button"
        aria-disabled={prevDisabled}
        className={`arrow ${prevDisabled ? 'disabled' : ''}`}
        onClick={() => !prevDisabled && onPageChange(pageIndex - 1)}
      >
        &laquo;
      </span>
      {`Displaying ${start}–${end} of ${totalCount}`}
      <span
        role="button"
        aria-disabled={nextDisabled}
        className={`arrow ${nextDisabled ? 'disabled' : ''}`}
        onClick={() => !nextDisabled && onPageChange(pageIndex + 1)}
      >
        &raquo;
      </span>
    </div>
  )
}
