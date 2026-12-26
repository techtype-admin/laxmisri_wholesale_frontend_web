export default function Main({
  title,
  subtitle,
  toast = '',
  children,
}) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
      {(title || subtitle) && (
        <div className="border-l-4 border-amber-600 bg-white p-5 shadow-sm">
          {title && (
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          )}
          {subtitle && (
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          )}
        </div>
      )}

      {toast && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {toast}
        </div>
      )}

      {children}
    </main>
  );
}