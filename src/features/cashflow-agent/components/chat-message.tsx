import { ZPill, ZTable, ZTd, ZTh } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { ChatMessageRole } from '../enums';
import type { CashflowChatMessage, ChatHighlight, ChatTable } from '../types';

function MessageHighlights({ highlights }: { highlights: ChatHighlight[] }) {
  return (
    <div className='mt-2.5 flex flex-wrap gap-1.5'>
      {highlights.map((h) => (
        <ZPill key={h.label} tone={h.tone}>
          <span>{h.label}:</span>
          <span className='num font-bold'>{h.value}</span>
        </ZPill>
      ))}
    </div>
  );
}

function MessageTable({ table }: { table: ChatTable }) {
  return (
    <div className='border-z-line-soft bg-z-surface mt-2.5 overflow-hidden rounded-xl border'>
      <div className='bg-z-sunken text-z-muted px-3 py-1.5 text-[11px] font-semibold uppercase'>
        {table.title}
      </div>
      <ZTable>
        <thead>
          <tr>
            {table.columns.map((column) => (
              <ZTh key={column} className='first:pl-3 last:pr-3'>
                {column}
              </ZTh>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.cells.map((cell, cellIndex) => (
                <ZTd key={cellIndex} className='py-2.5 text-[12px] first:pl-3 last:pr-3'>
                  {cell}
                </ZTd>
              ))}
            </tr>
          ))}
        </tbody>
      </ZTable>
    </div>
  );
}

export function ChatMessage({ message }: { message: CashflowChatMessage }) {
  const isUser = message.role === ChatMessageRole.USER;
  return (
    <div className={cn('flex flex-col gap-2', isUser ? 'items-end' : 'items-start')}>
      <div
        className={cn(
          'max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed',
          isUser
            ? 'bg-z-primary text-z-on-primary font-medium'
            : 'border-z-line bg-z-sunken text-z-fg border'
        )}
      >
        <p className='m-0 whitespace-pre-line'>{message.content}</p>
        {!isUser && message.highlights && message.highlights.length > 0 && (
          <MessageHighlights highlights={message.highlights} />
        )}
        {!isUser && message.table && message.table.rows.length > 0 && (
          <MessageTable table={message.table} />
        )}
      </div>
    </div>
  );
}
