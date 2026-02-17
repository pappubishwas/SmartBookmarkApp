'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { User } from '@supabase/supabase-js'
import { Trash2, ExternalLink, Plus, Loader2 } from 'lucide-react'

type Bookmark = {
  id: string
  title: string
  url: string
  user_id: string
}

export default function BookmarkManager({ user }: { user: User }) {
  const supabase = createClient()
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {

    const fetchBookmarks = async () => {
      const { data } = await supabase
        .from('bookmarks')
        .select('*')
        .order('created_at', { ascending: false })
      if (data) setBookmarks(data)
    }

    fetchBookmarks()

    const channel = supabase
      .channel('realtime bookmarks')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'bookmarks',
        filter: `user_id=eq.${user.id}` 
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setBookmarks((prev) => [payload.new as Bookmark, ...prev])
        } else if (payload.eventType === 'DELETE') {
          setBookmarks((prev) => prev.filter(b => b.id !== payload.old.id))
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, user.id])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title || !url) return

    setLoading(true)
    const { error } = await supabase.from('bookmarks').insert({
      title,
      url,
      user_id: user.id
    })
    
    if (!error) {
      setTitle('')
      setUrl('')
    } else {
      alert('Error adding bookmark')
    }
    setLoading(false)
  }

  const handleDelete = async (id: string) => {
    await supabase.from('bookmarks').delete().eq('id', id)
  }

  return (
    <div className="w-full max-w-md mx-auto space-y-8">
      {/* Add Form */}
      <form onSubmit={handleAdd} className="bg-gray-800 p-6 rounded-lg border border-gray-700 space-y-4 shadow-xl">
        <h2 className="text-xl font-semibold text-white">Add New Bookmark</h2>
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Title (e.g., My Portfolio)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-gray-900 border border-gray-700 rounded p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none"
            required
          />
          <input
            type="url"
            placeholder="URL (https://...)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full bg-gray-900 border border-gray-700 rounded p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none"
            required
          />
        </div>
        <button 
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 rounded-md transition flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <Loader2 className="animate-spin w-4 h-4"/> : <Plus className="w-4 h-4"/>}
          Add Bookmark
        </button>
      </form>

      {/* List */}
      <div className="space-y-3">
        {bookmarks.length === 0 ? (
          <p className="text-center text-gray-500 mt-8">No bookmarks yet. Add one above!</p>
        ) : (
          bookmarks.map((bookmark) => (
            <div 
              key={bookmark.id}
              className="group bg-gray-900 border border-gray-800 p-4 rounded-lg flex items-center justify-between hover:border-gray-600 transition"
            >
              <div className="flex flex-col overflow-hidden mr-4">
                <span className="text-white font-medium truncate">{bookmark.title}</span>
                <a 
                  href={bookmark.url} 
                  target="_blank" 
                  rel="noreferrer"
                  className="text-blue-400 text-sm truncate flex items-center gap-1 hover:underline"
                >
                  {bookmark.url} <ExternalLink className="w-3 h-3"/>
                </a>
              </div>
              <button 
                onClick={() => handleDelete(bookmark.id)}
                className="text-gray-500 hover:text-red-500 p-2 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}