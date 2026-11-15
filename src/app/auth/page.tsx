import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false
  }
};

export default function AuthPage() {
  redirect(ROUTES.AUTH.SIGN_IN);
}
