import type { SearchItem } from '../types'

export class HashMapIndex<K, V> {
  private buckets: Array<Array<[K, V]>>
  private size = 0
  private readonly capacity: number

  constructor(capacity = 211) {
    this.capacity = capacity
    this.buckets = Array.from({ length: capacity }, () => [])
  }

  private hash(key: K): number {
    const text = String(key)
    let value = 5381
    for (let i = 0; i < text.length; i += 1) {
      value = (value * 33) ^ text.charCodeAt(i)
    }
    return Math.abs(value) % this.capacity
  }

  set(key: K, value: V): void {
    const bucket = this.buckets[this.hash(key)]
    const entry = bucket.find(([storedKey]) => storedKey === key)
    if (entry) {
      entry[1] = value
      return
    }
    bucket.push([key, value])
    this.size += 1
  }

  get(key: K): V | undefined {
    return this.buckets[this.hash(key)].find(([storedKey]) => storedKey === key)?.[1]
  }

  get length(): number {
    return this.size
  }
}

class TrieNode<T> {
  children = new Map<string, TrieNode<T>>()
  values = new Set<T>()
}

export class SearchTrie<T> {
  private root = new TrieNode<T>()
  nodeCount = 1

  insert(text: string, value: T): void {
    let node = this.root
    for (const char of normalize(text)) {
      if (!node.children.has(char)) {
        node.children.set(char, new TrieNode<T>())
        this.nodeCount += 1
      }
      node = node.children.get(char)!
      node.values.add(value)
    }
  }

  prefix(prefix: string): T[] {
    let node = this.root
    for (const char of normalize(prefix)) {
      const next = node.children.get(char)
      if (!next) return []
      node = next
    }
    return [...node.values]
  }
}

export function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '')
}

export class TeachingSearchEngine {
  private exactIndex = new HashMapIndex<string, SearchItem>()
  private trie = new SearchTrie<string>()
  private items = new Map<string, SearchItem>()

  constructor(items: SearchItem[]) {
    for (const item of items) {
      this.items.set(item.id, item)
      this.exactIndex.set(normalize(item.rawId), item)
      this.exactIndex.set(normalize(item.title), item)
      for (const suffix of suffixes(item.title)) {
        this.trie.insert(suffix, item.id)
      }
      for (const suffix of suffixes(item.rawId)) {
        this.trie.insert(suffix, item.id)
      }
    }
  }

  exact(query: string): SearchItem[] {
    const item = this.exactIndex.get(normalize(query))
    return item ? [item] : []
  }

  fuzzy(query: string, limit = 8): SearchItem[] {
    const ids = this.trie.prefix(query)
    return ids
      .map((id) => this.items.get(id))
      .filter((item): item is SearchItem => Boolean(item))
      .slice(0, limit)
  }

  benchmark(query: string): { exactMs: number; fuzzyMs: number; exactCount: number; fuzzyCount: number } {
    const exactStart = performance.now()
    const exactResult = this.exact(query)
    const exactMs = performance.now() - exactStart
    const fuzzyStart = performance.now()
    const fuzzyResult = this.fuzzy(query)
    const fuzzyMs = performance.now() - fuzzyStart
    return {
      exactMs,
      fuzzyMs,
      exactCount: exactResult.length,
      fuzzyCount: fuzzyResult.length,
    }
  }

  get indexSize(): number {
    return this.exactIndex.length
  }

  get trieNodeCount(): number {
    return this.trie.nodeCount
  }
}

function suffixes(value: string): string[] {
  const text = normalize(value)
  return Array.from({ length: text.length }, (_, index) => text.slice(index))
}

export function heapSort<T>(input: T[], compare: (a: T, b: T) => number): T[] {
  const source = [...input]

  const siftDown = (start: number, end: number) => {
    let root = start
    while (root * 2 + 1 <= end) {
      let child = root * 2 + 1
      if (child + 1 <= end && compare(source[child], source[child + 1]) < 0) {
        child += 1
      }
      if (compare(source[root], source[child]) >= 0) return
      ;[source[root], source[child]] = [source[child], source[root]]
      root = child
    }
  }

  for (let start = Math.floor(source.length / 2) - 1; start >= 0; start -= 1) {
    siftDown(start, source.length - 1)
  }
  for (let end = source.length - 1; end > 0; end -= 1) {
    ;[source[0], source[end]] = [source[end], source[0]]
    siftDown(0, end - 1)
  }
  return source
}

export class PriorityQueue<T> {
  private heap: T[] = []
  private readonly compare: (a: T, b: T) => number

  constructor(compare: (a: T, b: T) => number) {
    this.compare = compare
  }

  push(value: T): void {
    this.heap.push(value)
    this.bubbleUp(this.heap.length - 1)
  }

  pop(): T | undefined {
    if (this.heap.length === 0) return undefined
    const top = this.heap[0]
    const last = this.heap.pop()!
    if (this.heap.length > 0) {
      this.heap[0] = last
      this.bubbleDown(0)
    }
    return top
  }

  get size(): number {
    return this.heap.length
  }

  private bubbleUp(index: number): void {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2)
      if (this.compare(this.heap[index], this.heap[parent]) >= 0) return
      ;[this.heap[index], this.heap[parent]] = [this.heap[parent], this.heap[index]]
      index = parent
    }
  }

  private bubbleDown(index: number): void {
    while (index < this.heap.length) {
      const left = index * 2 + 1
      const right = left + 1
      let smallest = index
      if (left < this.heap.length && this.compare(this.heap[left], this.heap[smallest]) < 0) {
        smallest = left
      }
      if (right < this.heap.length && this.compare(this.heap[right], this.heap[smallest]) < 0) {
        smallest = right
      }
      if (smallest === index) return
      ;[this.heap[index], this.heap[smallest]] = [this.heap[smallest], this.heap[index]]
      index = smallest
    }
  }
}

export class NotificationQueue<T> {
  private items: T[] = []
  private head = 0

  enqueue(value: T): number {
    this.items.push(value)
    return this.length
  }

  dequeue(): T | undefined {
    if (this.head >= this.items.length) return undefined
    const value = this.items[this.head]
    this.head += 1
    if (this.head > 64 && this.head * 2 > this.items.length) {
      this.items = this.items.slice(this.head)
      this.head = 0
    }
    return value
  }

  get length(): number {
    return this.items.length - this.head
  }
}

export function formatDuration(milliseconds: number): string {
  if (milliseconds < 0.01) return '< 0.01 ms'
  return `${milliseconds.toFixed(3)} ms`
}
