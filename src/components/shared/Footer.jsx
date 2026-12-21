import logoTxtUrl from '../../assets/padeleando-txt.webp'

export default function Footer() {
  return (
    <footer className="border-t border-border bg-base px-6 py-5 mt-6">
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
        <img src={logoTxtUrl} alt="Padeleando" width="193" height="40" className="max-h-8 w-auto grayscale opacity-70" />
        <p className="m-0 flex items-baseline gap-3 text-[12px] text-muted font-sans">
          <span>© {new Date().getFullYear()} Padeleando</span>
          <span className="text-[11px] text-dim">v{import.meta.env.VITE_APP_VERSION}</span>
        </p>
      </div>
    </footer>
  )
}
