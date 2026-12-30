import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface AdminPaginationProps {
  currentPage: number;
  pageSize: number;
  totalRecords: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
}

export function AdminPagination({
  currentPage,
  pageSize,
  totalRecords,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
}: AdminPaginationProps) {
  const totalPages = Math.ceil(totalRecords / pageSize);
  const startIndex = currentPage * pageSize + 1;
  const endIndex = Math.min((currentPage + 1) * pageSize, totalRecords);

  const handlePrevious = () => {
    if (currentPage > 0) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages - 1) {
      onPageChange(currentPage + 1);
    }
  };

  const handlePageClick = (page: number) => {
    onPageChange(page);
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 0; i < totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 2) {
        for (let i = 0; i < 3; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages - 1);
      } else if (currentPage >= totalPages - 3) {
        pages.push(0);
        pages.push('...');
        for (let i = totalPages - 3; i < totalPages; i++) pages.push(i);
      } else {
        pages.push(0);
        pages.push('...');
        pages.push(currentPage - 1);
        pages.push(currentPage);
        pages.push(currentPage + 1);
        pages.push('...');
        pages.push(totalPages - 1);
      }
    }
    return pages;
  };

  if (totalRecords === 0) {
    return null;
  }

  return (
    <div className="glass-panel" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
      <div className="muted" style={{ fontSize: '14px' }}>
        Showing {startIndex} to {endIndex} of {totalRecords} entries
      </div>

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        {onPageSizeChange && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '16px' }}>
            <span className="muted" style={{ fontSize: '14px' }}>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              style={{
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid var(--field-border)',
                background: 'var(--field-background)',
                color: 'var(--cloud)',
              }}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        )}

        <button
          type="button"
          className="button button-quiet"
          onClick={handlePrevious}
          disabled={currentPage === 0}
          style={{ padding: '6px 10px', borderRadius: '6px', opacity: currentPage === 0 ? 0.5 : 1 }}
        >
          <ChevronLeft size={16} />
        </button>

        {getPageNumbers().map((page, index) => (
          typeof page === 'number' ? (
            <button
              key={index}
              type="button"
              className={page === currentPage ? 'button button-coral' : 'button button-quiet'}
              onClick={() => handlePageClick(page)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                minWidth: '36px',
              }}
            >
              {page + 1}
            </button>
          ) : (
            <span key={index} className="muted" style={{ padding: '6px 12px' }}>
              {page}
            </span>
          )
        ))}

        <button
          type="button"
          className="button button-quiet"
          onClick={handleNext}
          disabled={currentPage >= totalPages - 1}
          style={{ padding: '6px 10px', borderRadius: '6px', opacity: currentPage >= totalPages - 1 ? 0.5 : 1 }}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
