import { Link } from 'react-router'

export function AppHeader() {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        <span className="text-base font-semibold tracking-tight">첫자소</span>
        <nav aria-label="주요 메뉴">
          <Link
            to="/applications"
            className="inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium text-foreground underline-offset-4 hover:bg-accent hover:underline"
          >
            지원 현황
          </Link>
        </nav>
      </div>
    </header>
  )
}
