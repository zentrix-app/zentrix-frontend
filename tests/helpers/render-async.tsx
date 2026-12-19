import type * as React from 'react';
import { renderToReadableStream } from 'react-dom/server';

/** Renders a tree that may contain async server components to static HTML. */
export async function renderAsync(element: React.ReactElement): Promise<string> {
  const stream = await renderToReadableStream(element);
  await stream.allReady;
  return new Response(stream).text();
}
