import { ChevronRight, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MobilePaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function MobilePagination({ currentPage, totalPages, onPageChange }: MobilePaginationProps) {
  if (totalPages <= 1) return null;

  const getVisiblePages = () => {
    const pages: (number | string)[] = [];
    
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    
    return pages;
  };

  const visiblePages = getVisiblePages();

  return (
    <div className="flex flex-nowrap items-center justify-center gap-1 pt-3 pb-0 -mb-4 w-full overflow-visible">
      <button 
        onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
        disabled={currentPage === 1}
        className="btn-secondary min-w-[34px] w-[34px] h-10 p-0 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed shrink-0 rounded-lg"
      >
        <ChevronRight className="w-4 h-4 rotate-180" />
      </button>

      {visiblePages.map((page, index) => {
        if (page === '...') {
          return (
            <div key={`ellipsis-${index}`} className="min-w-[20px] w-5 h-10 flex items-center justify-center text-text-placeholder shrink-0">
              <MoreHorizontal className="w-4 h-4" />
            </div>
          );
        }

        const isCurrent = page === currentPage;
        return (
          <button
            key={page}
            onClick={() => onPageChange(page as number)}
            className={cn(
              "min-w-[32px] w-[32px] h-10 flex items-center justify-center rounded-lg text-[13px] font-bold transition-all shrink-0",
              isCurrent 
                ? "bg-primary text-white shadow-md shadow-primary/20" 
                : "btn-secondary text-text-secondary hover:text-text-primary"
            )}
          >
            {page}
          </button>
        );
      })}

      <button 
        onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
        disabled={currentPage >= totalPages}
        className="btn-secondary min-w-[34px] w-[34px] h-10 p-0 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed shrink-0 rounded-lg"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
