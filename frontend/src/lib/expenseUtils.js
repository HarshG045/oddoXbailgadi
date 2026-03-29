/** Client-side helpers — no API changes */

export function csvEscape(value) {
  const s = value == null ? '' : String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/**
 * @param {Array<Record<string, unknown>>} rows
 * @param {string[]} columns - keys in order
 */
export function buildExpenseCsv(rows, columns) {
  const header = columns.join(',');
  const lines = rows.map((row) =>
    columns.map((c) => csvEscape(row[c])).join(',')
  );
  return `\uFEFF${header}\n${lines.join('\n')}`;
}

export function downloadTextFile(filename, content, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function filterAndSortExpenses(list, { statusFilter, search, sort }) {
  let r = Array.isArray(list) ? [...list] : [];
  if (statusFilter && statusFilter !== 'all') {
    r = r.filter((e) => e.status === statusFilter);
  }
  const q = (search || '').trim().toLowerCase();
  if (q) {
    r = r.filter((e) => {
      const cat = String(e.category || '').toLowerCase();
      const desc = String(e.description || '').toLowerCase();
      const amt = String(e.amount ?? '');
      const cur = String(e.currency_code || '');
      const id = String(e.id ?? '');
      return (
        cat.includes(q) ||
        desc.includes(q) ||
        amt.includes(q) ||
        cur.toLowerCase().includes(q) ||
        id.includes(q)
      );
    });
  }

  if (sort === 'date_desc') {
    r.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  } else if (sort === 'date_asc') {
    r.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  } else if (sort === 'amount_desc') {
    r.sort((a, b) => Number(b.amount) - Number(a.amount));
  } else if (sort === 'amount_asc') {
    r.sort((a, b) => Number(a.amount) - Number(b.amount));
  }

  return r;
}
