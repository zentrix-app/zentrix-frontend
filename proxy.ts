import { clerkMiddleware } from '@clerk/nextjs/server';

const clerkMiddlewareHandler = clerkMiddleware();

export default clerkMiddlewareHandler;

export const config = {
  matcher: ['/dashboard/:path*'],
};
