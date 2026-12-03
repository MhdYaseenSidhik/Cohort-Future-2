import { flexRender, getCoreRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';

export interface ColMeta { numeric?: boolean; className?: string }

/** Sortable table: sticky header, numerics right-aligned, scrolls inside its own card (never the page). */
export function DataTable<T>({ data, columns, initialSort, onRowClick, rowKey, renderExpanded, expandedKey, caption, maxHeight = 'max-h-table' }: {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  initialSort?: SortingState;
  onRowClick?: (row: T) => void;
  rowKey: (row: T) => string;
  renderExpanded?: (row: T) => ReactNode;
  expandedKey?: string | null;
  caption: string;
  maxHeight?: string;
}) {
  const [sorting, setSorting] = useState<SortingState>(initialSort ?? []);
  const table = useReactTable({ data, columns, state: { sorting }, onSortingChange: setSorting, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel() });
  return (
    <div className={`overflow-auto rounded-md border border-line/[0.12] ${maxHeight}`} tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 z-[1] bg-surface-2">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => {
                const meta = (h.column.columnDef.meta ?? {}) as ColMeta;
                const dir = h.column.getIsSorted();
                return (
                  <th key={h.id} scope="col" aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none'} className={`whitespace-nowrap border-b border-line/[0.12] p-0 text-xs font-semibold text-ink-2 ${meta.numeric ? 'text-right' : 'text-left'}`}>
                    <button type="button" onClick={h.column.getToggleSortingHandler()} className={`flex min-h-ctl w-full items-center gap-1 px-3 hover:text-ink ${meta.numeric ? 'justify-end' : ''}`}>
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      {dir === 'asc' ? <ArrowUp size={12} aria-hidden="true" /> : dir === 'desc' ? <ArrowDown size={12} aria-hidden="true" /> : <ChevronsUpDown size={12} className="text-ink-3" aria-hidden="true" />}
                    </button>
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => {
            const key = rowKey(row.original);
            return (
              <FragmentRow key={key}>
                <tr
                  className={`border-b border-line/[0.12] transition-colors hover:bg-surface-2 ${onRowClick ? 'cursor-pointer' : ''}`}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                >
                  {row.getVisibleCells().map((c) => {
                    const meta = (c.column.columnDef.meta ?? {}) as ColMeta;
                    return (
                      <td key={c.id} className={`px-3 py-2 align-top ${meta.numeric ? 'text-right tabular-nums whitespace-nowrap' : ''} ${meta.className ?? ''}`}>
                        {flexRender(c.column.columnDef.cell, c.getContext())}
                      </td>
                    );
                  })}
                </tr>
                {renderExpanded && expandedKey === key && (
                  <tr className="border-b border-line/[0.12] bg-surface-2">
                    <td colSpan={columns.length} className="p-4">{renderExpanded(row.original)}</td>
                  </tr>
                )}
              </FragmentRow>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function FragmentRow({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
