import React from 'react';

interface HeadingProps {
  title: React.ReactNode;
  description: string;
}

export function Heading({ title, description }: HeadingProps) {
  return (
    <div>
      <div className='flex items-center gap-2'>
        {typeof title === 'string' ? (
          <h2 className='text-3xl font-bold tracking-tight'>{title}</h2>
        ) : (
          title
        )}
      </div>
      <p className='text-muted-foreground text-sm'>{description}</p>
    </div>
  );
}
