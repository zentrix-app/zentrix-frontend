export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Auth pages handle their own layouts (split-panel, centered, etc.)
  // This layout provides just the theme context if needed
  return <>{children}</>;
}