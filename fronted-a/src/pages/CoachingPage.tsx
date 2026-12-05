import { useParams } from 'react-router'
import { AppHeader } from '@/components/AppHeader'

// Owner: FE-B
export function CoachingPage() {
  const { id } = useParams()

  return (
    <div className="min-h-svh bg-background">
      <AppHeader />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <p className="text-sm text-muted-foreground">코칭 화면 준비 중 (지원서 #{id})</p>
      </main>
    </div>
  )
}
