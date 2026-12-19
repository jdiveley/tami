import { createContext, useContext, useState, useEffect } from 'react'
import { work as defaultWork } from '../data/work'
import { testimonials as defaultTestimonials } from '../data/testimonials'
import { platforms as defaultPlatforms } from '../data/platforms'
import { posts as defaultPosts } from '../data/posts'

const DataContext = createContext(null)

export const defaultHero = {
  greeting: "Hi there,\nI'm Tami :)",
  titlePre: "I'm a leader in",
  underline1: "experience\ndesign",
  underline2: "customer success!",
  sub: "I love working with early stage startups, helping them to grow by designing and leading Customer Success and Product Success strategies for the post-sales customer life cycle.",
  photoUrl: null,
}

async function tryFetch(url, fallback) {
  try {
    const res = await fetch(url)
    if (!res.ok) return fallback
    return await res.json()
  } catch {
    return fallback
  }
}

export function DataProvider({ children }) {
  const [hero, setHero] = useState(defaultHero)
  const [work, setWork] = useState(defaultWork)
  const [testimonials, setTestimonials] = useState(defaultTestimonials)
  const [platforms, setPlatforms] = useState(defaultPlatforms)
  const [posts, setPosts] = useState(defaultPosts)

  useEffect(() => {
    Promise.all([
      tryFetch('/api/data/hero', defaultHero),
      tryFetch('/api/data/work', defaultWork),
      tryFetch('/api/data/testimonials', defaultTestimonials),
      tryFetch('/api/data/platforms', defaultPlatforms),
      tryFetch('/api/data/posts', defaultPosts),
    ]).then(([h, w, t, p, po]) => {
      setHero(h)
      setWork(w)
      setTestimonials(t)
      setPlatforms(p)
      setPosts(po)
    })
  }, [])

  const categories = [...new Set(posts.flatMap(p => p.categories))]

  return (
    <DataContext.Provider value={{
      hero, setHero,
      work, setWork,
      testimonials, setTestimonials,
      platforms, setPlatforms,
      posts, setPosts,
      categories,
    }}>
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  return useContext(DataContext)
}
