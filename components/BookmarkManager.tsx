'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/utils/supabase/client'
import { User } from '@supabase/supabase-js'
import { Trash2, ExternalLink, Plus, Loader2, Link as LinkIcon, Search, Zap, ZapOff } from 'lucide-react'

type Bookmark = {
  id: string
  title: string
  url: string
  user_id: string
  created_at: string
}

export default function BookmarkManager({ user }: { user: User }) {
  const [supabase] = useState(() => createClient())

  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('CONNECTING')

  useEffect(() => {
    const fetchBookmarks = async () => {
      const { data } = await supabase
        .from('bookmarks')
        .select('*')
        .order('created_at', { ascending: false })
      if (data) setBookmarks(data)
    }
    fetchBookmarks()
  }, [supabase])

  useEffect(() => {
    const channelName = `bookmarks-${user.id}-${Math.random()}`
    
    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'bookmarks' 
      }, (payload) => {
        console.log('⚡ Event Received:', payload)

        if (payload.eventType === 'INSERT') {
          const newRow = payload.new as Bookmark
          if (newRow.user_id === user.id) {
            setBookmarks(prev => [newRow, ...prev])
          }
        } 
        else if (payload.eventType === 'DELETE') {
          setBookmarks(prev => prev.filter(b => b.id !== payload.old.id))
        }
      })
      .subscribe((status) => {
        console.log(`🔌 Realtime Status: ${status}`)
        setStatus(status)
      })

    return () => {
      console.log('Cleaning up channel...')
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
    
    if (error) alert(error.message)
    else {
      setTitle('')
      setUrl('')
    }
    setLoading(false)
  }

  const handleDelete = async (id: string) => {
    await supabase.from('bookmarks').delete().eq('id', id)
  }

  const filteredBookmarks = bookmarks.filter(b => 
    b.title.toLowerCase().includes(search.toLowerCase()) || 
    b.url.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="grid grid-cols-1 lg:grid-cols-6 gap-8 w-full max-w-7xl mx-auto">     

      <div className="lg:col-span-3 space-y-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-2xl sticky top-8">
          <div className="flex items-center gap-2 mb-6 text-blue-400">
            <Plus className="w-5 h-5" />
            <h2 className="text-lg font-bold uppercase tracking-wider">New Entry</h2>
          </div>
          
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-500 uppercase">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-black/50 border border-gray-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none"
                placeholder="Site Name"
                required
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-500 uppercase">URL</label>
              <div className="relative">
                <LinkIcon className="absolute left-3 top-3.5 w-4 h-4 text-gray-600" />
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full bg-black/50 border border-gray-700 rounded-lg p-3 pl-10 text-white focus:border-blue-500 outline-none"
                  placeholder="https://..."
                  required
                />
              </div>
            </div>

            <button 
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 disabled:opacity-70 mt-4"
            >
              {loading ? <Loader2 className="animate-spin w-4 h-4"/> : "Save Bookmark"}
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-3 space-y-6">
        <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-2 flex items-center gap-2">
          <Search className="w-5 h-5 text-gray-500 ml-2" />
          <input 
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent w-full p-2 text-white focus:outline-none"
          />
        </div>

        <div className="space-y-3">
          {filteredBookmarks.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-gray-800 rounded-xl">
               <p className="text-gray-500">No bookmarks found.</p>
            </div>
          ) : (
            filteredBookmarks.map((bookmark) => (
              <div 
                key={bookmark.id}
                className="group bg-gray-900 border border-gray-800 p-5 rounded-xl hover:border-blue-500/50 transition-all flex items-start justify-between"
              >
                <div className="flex-1 pr-4 overflow-hidden">
                  <h3 className="text-white font-semibold text-lg truncate">{bookmark.title}</h3>
                  <a 
                    href={bookmark.url} 
                    target="_blank" 
                    rel="noreferrer"
                    className="text-gray-400 text-sm truncate flex items-center gap-1 hover:text-blue-400"
                  >
                    <ExternalLink className="w-3 h-3" />
                    {bookmark.url}
                  </a>
                </div>
                {bookmark.user_id === user.id && (
                  <button 
                    onClick={() => handleDelete(bookmark.id)}
                    className="text-gray-500 hover:text-red-400 p-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}