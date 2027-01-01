interface AuthHeadingProps {
  title: string;
  description?: string;
}

export function AuthHeading({ title, description }: AuthHeadingProps) {
  return (
    <div className='max-w-xl space-y-3'>
      <h1 className='text-[2rem] leading-[1.15] font-bold tracking-[-0.03em] text-balance sm:text-4xl lg:text-5xl lg:leading-[1.15]'>
        {title}
      </h1>
      {description && (
        <p className='text-muted-foreground max-w-md text-[15px] leading-relaxed'>{description}</p>
      )}
    </div>
  );
}
