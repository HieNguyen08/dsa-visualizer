export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="container flex justify-center py-10 sm:py-16">
      <div className="w-full max-w-sm">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function FormError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-md border border-destructive px-3 py-2 text-sm text-destructive">
      {children}
    </p>
  );
}
