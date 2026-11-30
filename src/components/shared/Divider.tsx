import type { HTMLAttributes } from 'react';

export type DividerProps = HTMLAttributes<HTMLHRElement>;

export function Divider({ className = '', ...resto }: DividerProps) {
  return <hr {...resto} className={`my-4 border-0 border-t border-borda ${className}`.trim()} />;
}
