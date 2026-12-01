import React from 'react';

interface TableProps {
  children: React.ReactNode;
  className?: string;
}

export const TableContainer: React.FC<TableProps> = ({ children, className = '' }) => (
  <div className={`bg-white border border-[#E2E8F0] rounded-lg overflow-hidden ${className}`}>
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-sm">{children}</table>
    </div>
  </div>
);

export const TableHead: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <thead className="bg-[#F4F6F9] border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
    {children}
  </thead>
);

export const TableHeaderCell: React.FC<React.ThHTMLAttributes<HTMLTableCellElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <th className={`px-4 py-3 whitespace-nowrap ${className}`} {...props}>
    {children}
  </th>
);

export const TableRow: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <tr
    className={`border-b border-[#E2E8F0] last:border-b-0 hover:bg-slate-50/80 transition-colors ${className}`}
    {...props}
  >
    {children}
  </tr>
);

export const TableCell: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <td className={`px-4 py-3 text-[#17212F] align-middle ${className}`} {...props}>
    {children}
  </td>
);
