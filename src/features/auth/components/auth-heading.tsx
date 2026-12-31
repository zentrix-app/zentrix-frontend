interface AuthHeadingProps {
  title: string;
  description: string;
}

export function AuthHeading({ title, description }: AuthHeadingProps) {
  return (
    <div className='space-y-2.5'>
      <h1 className='text-3xl font-bold tracking-tight text-balance'>{title}</h1>
      <p className='text-muted-foreground text-[15px] leading-relaxed text-pretty'>{description}</p>
    </div>
  );
}
