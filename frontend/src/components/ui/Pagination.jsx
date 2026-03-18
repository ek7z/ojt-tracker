const Pagination = ({ meta, page, onPageChange }) => {
  if (!meta || meta.last_page <= 1) return null

  const pages = []
  const total = meta.last_page
  const delta = 1

  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= page - delta && i <= page + delta)) {
      pages.push(i)
    } else if (pages[pages.length - 1] !== '...') {
      pages.push('...')
    }
  }

  return (
    <div className="px-4 py-3 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
      <span>Showing {meta.per_page * (page - 1) + 1}–{Math.min(meta.per_page * page, meta.total)} of {meta.total}</span>
      <div className="flex items-center gap-1">
        <button disabled={page <= 1} onClick={() => onPageChange(page - 1)}
          className="px-2.5 py-1 border border-gray-200 dark:border-gray-600 rounded-lg disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 text-xs">Prev</button>
        {pages.map((p, i) =>
          p === '...'
            ? <span key={`e${i}`} className="px-1 text-gray-300 dark:text-gray-600">...</span>
            : <button key={p} onClick={() => onPageChange(p)}
                className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors ${
                  p === page
                    ? 'bg-indigo-600 text-white'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300'
                }`}>{p}</button>
        )}
        <button disabled={page >= total} onClick={() => onPageChange(page + 1)}
          className="px-2.5 py-1 border border-gray-200 dark:border-gray-600 rounded-lg disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 text-xs">Next</button>
      </div>
    </div>
  )
}

export default Pagination
