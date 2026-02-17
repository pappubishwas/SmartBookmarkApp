'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { User } from '@supabase/supabase-js'
import AuthButton from '@/components/AuthButton'
import BookmarkManager from '@/components/BookmarkManager'

export default function Home() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) return <div className="min-h-screen bg-black flex items-center justify-center text-white">Loading...</div>

  return (
    <main className="min-h-screen bg-black text-gray-100 py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-8">
        <header className="text-center space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            Smart Bookmark
          </h1>
          <p className="text-gray-400">Real-time • Private • Secure</p>
        </header>

        {user ? (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-gray-900 p-4 rounded border border-gray-800">
              <span className="text-sm text-gray-300">Logged in as {user.email}</span>
              <button 
                onClick={() => supabase.auth.signOut()}
                className="text-xs text-red-400 hover:text-red-300 hover:underline"
              >
                Sign Out
              </button>
            </div>
            <BookmarkManager user={user} />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 bg-gray-900 rounded-lg border border-gray-800">
            <p className="mb-6 text-gray-300">Please sign in to manage your bookmarks</p>
            <AuthButton />
          </div>
        )}
      </div>
    </main>
  )
}