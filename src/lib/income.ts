import type { IconName } from './categories';

export interface IncomeSource {
  id: string;
  label: string;
  icon: IconName;
}

export const INCOME_SOURCES: IncomeSource[] = [
  { id: 'allowance', label: 'Allowance', icon: 'pouch' },
  { id: 'stipend', label: 'Stipend', icon: 'bank' },
  { id: 'salary', label: 'Salary', icon: 'briefcase' },
  { id: 'gift', label: 'Gift', icon: 'gift' },
  { id: 'refund', label: 'Refund', icon: 'refund' },
  { id: 'other', label: 'Other', icon: 'misc' },
];

export const ADJUST_SOURCE: IncomeSource = { id: 'adjust', label: 'Balance correction', icon: 'receipt' };

export const TRANSFER_SOURCE: IncomeSource = { id: 'transfer', label: 'Bank and cash', icon: 'bank' };

export function incomeSource(id: string): IncomeSource {
  if (id === ADJUST_SOURCE.id) return ADJUST_SOURCE;
  if (id === TRANSFER_SOURCE.id) return TRANSFER_SOURCE;
  return INCOME_SOURCES.find((s) => s.id === id) ?? INCOME_SOURCES[INCOME_SOURCES.length - 1];
}
