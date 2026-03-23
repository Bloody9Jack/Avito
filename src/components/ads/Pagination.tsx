import './Pagination.scss';

type PaginationProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
};

const getVisiblePages = (page: number, totalPages: number) => {
  const pages: number[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, start + 4);

  for (let current = start; current <= end; current += 1) {
    pages.push(current);
  }

  return pages;
};

export const Pagination = ({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) => {
  if (totalPages <= 1) {
    return null;
  }

  const visiblePages = getVisiblePages(page, totalPages);

  return (
    <nav className="pagination" aria-label="Пагинация объявлений">
      <button
        className="pagination__button"
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Предыдущая страница"
      >
        ‹
      </button>

      {visiblePages.map(currentPage => (
        <button
          key={currentPage}
          className={`pagination__button${
            currentPage === page ? ' pagination__button--active' : ''
          }`}
          type="button"
          onClick={() => onPageChange(currentPage)}
        >
          {currentPage}
        </button>
      ))}

      <button
        className="pagination__button"
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Следующая страница"
      >
        ›
      </button>
    </nav>
  );
};
