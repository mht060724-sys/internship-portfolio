import { useMemo, useRef, useState } from 'react'
import { BookOpen, Clock3, GraduationCap, Search, UserRound, X } from 'lucide-react'
import { TeachingSearchEngine } from '../lib/structures'
import type { SearchItem } from '../types'

interface SearchBarProps {
  engine: TeachingSearchEngine
  onSelect: (item: SearchItem) => void
}

const typeLabels = {
  student: '学生',
  teacher: '教师',
  course: '课程',
}

const typeIcons = {
  student: UserRound,
  teacher: GraduationCap,
  course: BookOpen,
}

export function SearchBar({ engine, onSelect }: SearchBarProps) {
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const blurTimer = useRef<number | null>(null)

  const results = useMemo(() => {
    if (!query.trim()) return []
    const exact = engine.exact(query)
    const fuzzy = engine.fuzzy(query)
    const seen = new Set<string>()
    return [...exact, ...fuzzy].filter((item) => {
      if (seen.has(item.id)) return false
      seen.add(item.id)
      return true
    })
  }, [engine, query])

  const exactIds = useMemo(() => new Set(engine.exact(query).map((item) => item.id)), [engine, query])

  const handleFocus = () => {
    if (blurTimer.current) window.clearTimeout(blurTimer.current)
    setFocused(true)
  }

  const handleBlur = () => {
    blurTimer.current = window.setTimeout(() => setFocused(false), 140)
  }

  const handleSelect = (item: SearchItem) => {
    onSelect(item)
    setQuery('')
    setFocused(false)
  }

  return (
    <div className="global-search">
      <Search size={17} className="search-leading" />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && results[0]) handleSelect(results[0])
          if (event.key === 'Escape') setFocused(false)
        }}
        placeholder="搜索学生、教师、课程或编号"
        aria-label="全局搜索"
      />
      {query ? (
        <button
          type="button"
          className="search-clear"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setQuery('')}
          aria-label="清空搜索"
        >
          <X size={14} />
        </button>
      ) : (
        <span className="search-shortcut">⌘ K</span>
      )}

      {focused && (
        <div className="search-popover">
          {!query.trim() ? (
            <div className="search-hints">
              <span className="search-popover-label">快速查找</span>
              <div className="hint-chips">
                {['张明远', 'CS201', '李静', '2023010101'].map((hint) => (
                  <button key={hint} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => setQuery(hint)}>
                    {hint}
                  </button>
                ))}
              </div>
              <p>支持姓名、学号、工号、课程编号的精确与模糊查找</p>
            </div>
          ) : results.length > 0 ? (
            <>
              <div className="search-popover-head">
                <span className="search-popover-label">找到 {results.length} 条结果</span>
                <span className="latency-label">
                  <Clock3 size={12} />
                  Hash / Trie
                </span>
              </div>
              <div className="search-results">
                {results.map((item) => {
                  const Icon = typeIcons[item.type]
                  return (
                    <button
                      type="button"
                      className="search-result"
                      key={item.id}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => handleSelect(item)}
                    >
                      <span className={`search-result-icon type-${item.type}`}>
                        <Icon size={17} />
                      </span>
                      <span className="search-result-copy">
                        <span>
                          <strong>{item.title}</strong>
                          <em>{typeLabels[item.type]}</em>
                          {exactIds.has(item.id) ? <b>精确</b> : null}
                        </span>
                        <small>{item.subtitle}</small>
                      </span>
                      <span className="search-result-meta">{item.meta}</span>
                    </button>
                  )
                })}
              </div>
            </>
          ) : (
            <div className="search-empty">
              <Search size={21} />
              <strong>未找到匹配内容</strong>
              <span>尝试输入姓名片段、学号后四位或课程编号</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
