"use client"

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function AnalyticsPage() {
  const router = useRouter()

  useEffect(() => {
    // Redirect public analytics to admin dashboard. Analytics views are admin-only.
    router.replace('/admin')
  }, [router])

  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">Analytics (Admin Only)</h1>
        <p className="text-sm text-gray-500 mt-2">Redirecting to admin dashboard...</p>
      </div>
    </div>
  )
}
