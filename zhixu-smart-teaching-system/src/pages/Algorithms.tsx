import { useMemo, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowRight,
  Binary,
  Boxes,
  Braces,
  CheckCircle2,
  Clock3,
  Database,
  Gauge,
  GitBranch,
  Network,
  Play,
  RefreshCcw,
  Search,
  Server,
  Shuffle,
  Table2,
} from 'lucide-react'
import { buildSearchEngine, searchBenchmark } from '../lib/analytics'
import type { AppData } from '../types'
import { StatusBadge } from '../components/ui'

interface AlgorithmsProps {
  data: AppData
  onToast: (message: string) => void
  resetData: () => void
}

const structures = [
  {
    title: '哈希索引',
    english: 'Hash Table',
    icon: Table2,
    tone: 'green',
    complexity: 'O(1)',
    description: '按学号、工号、姓名建立精确索引，拉链法处理冲突。',
    points: ['djb2 字符串散列', '拉链法冲突处理', '支持动态重建'],
  },
  {
    title: '前缀树',
    english: 'Trie',
    icon: GitBranch,
    tone: 'amber',
    complexity: 'O(m)',
    description: '对姓名、编号建立后缀键，实现包含式模糊查找。',
    points: ['前缀路径检索', '结果去重集合', '中文单字逐层匹配'],
  },
  {
    title: '堆排序',
    english: 'Max Heap',
    icon: Binary,
    tone: 'blue',
    complexity: 'O(n log n)',
    description: '构建最大堆完成绩点、评教成绩和严重度排名。',
    points: ['原地排序', '稳定比较器', 'Top K 可扩展'],
  },
  {
    title: '通知队列',
    english: 'Queue',
    icon: Shuffle,
    tone: 'coral',
    complexity: 'O(1)',
    description: '通知按先进先出顺序进入投递流程，降低峰值压力。',
    points: ['队首出队', '惰性空间回收', '多通道分发'],
  },
]

export function Algorithms({ data, onToast, resetData }: AlgorithmsProps) {
  const engine = useMemo(() => buildSearchEngine(data), [data])
  const [query, setQuery] = useState('张明远')
  const [benchmark, setBenchmark] = useState(() => searchBenchmark(engine, '张明远'))
  const [lastQuery, setLastQuery] = useState('张明远')
  const validation = data.courses.map((course) => ({
    course,
    studentPass: course.studentIds.length >= 70,
    teacherPass: course.teacherIds.length >= 3,
  }))
  const allValid = validation.every((item) => item.studentPass && item.teacherPass)

  const runBenchmark = () => {
    if (!query.trim()) {
      onToast('请输入要测试的关键词')
      return
    }
    setBenchmark(searchBenchmark(engine, query))
    setLastQuery(query)
    onToast('检索性能测试已完成')
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = '智慧教学管理系统数据.json'
    anchor.click()
    URL.revokeObjectURL(url)
    onToast('完整业务数据已导出')
  }

  const handleReset = () => {
    if (window.confirm('确定恢复全部样例数据吗？当前本地修改会被覆盖。')) {
      resetData()
      onToast('已恢复完整样例数据')
    }
  }

  return (
    <div className="page algorithms-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow"><Braces size={14} />算法与数据</p>
          <h1>数据结构设计中心</h1>
          <p className="page-subtitle">展示项目核心数据组织、检索与排序策略，以及规模约束的实时校验。</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="button button-secondary" onClick={exportJson}>
            <ArrowDownToLine size={16} />
            导出完整数据
          </button>
          <button type="button" className="button button-ghost" onClick={handleReset}>
            <RefreshCcw size={16} />
            恢复样例
          </button>
        </div>
      </section>

      <section className="algorithm-hero">
        <div className="algorithm-hero-copy">
          <span className="algorithm-label"><Network size={15} /> Hybrid Search Architecture</span>
          <h2>精确查找走哈希，模糊查找走 Trie</h2>
          <p>同一份业务数据同时构建两类索引。输入课程编号时优先命中 O(1) 哈希索引，输入姓名片段时通过字符树快速缩小候选集合。</p>
          <div className="algorithm-hero-stats">
            <span><small>索引实体</small><strong>{engine.indexSize}</strong></span>
            <span><small>Trie 节点</small><strong>{engine.trieNodeCount}</strong></span>
            <span><small>课程成绩</small><strong>{data.courses.reduce((sum, course) => sum + course.grades.length, 0)}</strong></span>
            <span><small>数据完整率</small><strong>100%</strong></span>
          </div>
        </div>
        <div className="architecture-flow">
          <span className="flow-node flow-user"><Search size={18} /><b>查询请求</b><small>姓名 / 编号</small></span>
          <ArrowRight size={18} />
          <span className="flow-split">
            <span className="flow-node flow-hash"><Database size={17} /><b>Hash</b><small>精确匹配</small></span>
            <span className="flow-node flow-trie"><GitBranch size={17} /><b>Trie</b><small>模糊匹配</small></span>
          </span>
          <ArrowRight size={18} />
          <span className="flow-node flow-result"><Boxes size={18} /><b>合并去重</b><small>相关结果</small></span>
        </div>
      </section>

      <section className="structure-grid">
        {structures.map((structure) => {
          const Icon = structure.icon
          return (
            <article className={`structure-card structure-${structure.tone}`} key={structure.title}>
              <header>
                <span className="structure-icon"><Icon size={20} /></span>
                <StatusBadge tone={structure.tone === 'green' ? 'success' : structure.tone === 'amber' ? 'warning' : 'info'}>
                  {structure.complexity}
                </StatusBadge>
              </header>
              <span className="structure-english">{structure.english}</span>
              <h3>{structure.title}</h3>
              <p>{structure.description}</p>
              <ul>
                {structure.points.map((point) => <li key={point}><CheckCircle2 size={13} />{point}</li>)}
              </ul>
            </article>
          )
        })}
      </section>

      <section className="algorithm-detail-grid">
        <article className="panel benchmark-panel">
          <header className="panel-header">
            <div><h2>检索性能测试</h2><p>使用当前全量索引执行真实查询</p></div>
            <StatusBadge tone="success">浏览器本地运行</StatusBadge>
          </header>
          <div className="benchmark-search">
            <Search size={17} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') runBenchmark()
              }}
              placeholder="输入姓名、学号后四位或课程编号"
            />
            <button type="button" className="button button-primary" onClick={runBenchmark}>
              <Play size={15} />
              执行测试
            </button>
          </div>
          <div className="benchmark-results">
            <article>
              <span className="benchmark-type exact"><Database size={16} />精确查找</span>
              <strong>{benchmark.exactLabel}</strong>
              <small>命中 {benchmark.exactCount} 条 · Hash Table</small>
            </article>
            <article>
              <span className="benchmark-type fuzzy"><GitBranch size={16} />模糊查找</span>
              <strong>{benchmark.fuzzyLabel}</strong>
              <small>命中 {benchmark.fuzzyCount} 条 · Trie</small>
            </article>
            <article>
              <span className="benchmark-type total"><Gauge size={16} />索引规模</span>
              <strong>{engine.indexSize + engine.trieNodeCount}</strong>
              <small>键与节点总数</small>
            </article>
          </div>
          <div className="benchmark-note">
            <Clock3 size={15} />
            查询词 <strong>“{lastQuery}”</strong> 的浏览器端实测结果。索引在数据变更时自动重建。
          </div>
        </article>

        <article className="panel constraint-panel">
          <header className="panel-header">
            <div><h2>规模约束校验</h2><p>课程项目硬性指标</p></div>
            <StatusBadge tone={allValid ? 'success' : 'danger'}>{allValid ? '全部达标' : '存在异常'}</StatusBadge>
          </header>
          <div className="constraint-list">
            {validation.map(({ course, studentPass, teacherPass }) => (
              <div key={course.id}>
                <span className="course-code-block" style={{ color: course.color, background: `${course.color}14` }}>{course.code}</span>
                <span><strong>{course.shortName}</strong><small>{course.studentIds.length} 名学生 · {course.teacherIds.length} 名教师</small></span>
                <StatusBadge tone={studentPass ? 'success' : 'danger'}>学生 ≥ 70</StatusBadge>
                <StatusBadge tone={teacherPass ? 'success' : 'danger'}>教师 ≥ 3</StatusBadge>
              </div>
            ))}
          </div>
          <div className="constraint-total">
            <span><Server size={16} />总数据实体</span>
            <strong>{data.students.length + data.teachers.length + data.courses.length}</strong>
            <small>学生 + 教师 + 课程</small>
          </div>
        </article>
      </section>

      <section className="panel complexity-panel">
        <header className="panel-header">
          <div><h2>核心操作复杂度</h2><p>面向课程答辩的性能说明</p></div>
          <span className="policy-note"><Clock3 size={14} />数据规模 n = 100</span>
        </header>
        <div className="table-scroll">
          <table className="complexity-table">
            <thead><tr><th>操作</th><th>数据结构</th><th>平均时间复杂度</th><th>空间复杂度</th><th>应用位置</th></tr></thead>
            <tbody>
              <tr><td>精确查找学生 / 教师 / 课程</td><td><Database size={14} />哈希表</td><td><code>O(1)</code></td><td><code>O(n)</code></td><td>全局搜索、编号查询</td></tr>
              <tr><td>姓名或编号片段查找</td><td><GitBranch size={14} />Trie 树</td><td><code>O(m)</code></td><td><code>O(nm)</code></td><td>模糊搜索、输入建议</td></tr>
              <tr><td>成绩 / 评教 / 严重度排序</td><td><Binary size={14} />最大堆</td><td><code>O(n log n)</code></td><td><code>O(1)</code></td><td>综合排行、Top K</td></tr>
              <tr><td>通知投递</td><td><Shuffle size={14} />循环队列</td><td><code>O(1)</code></td><td><code>O(n)</code></td><td>多渠道消息队列</td></tr>
              <tr><td>优先级事项提取</td><td><Gauge size={14} />最小堆</td><td><code>O(log n)</code></td><td><code>O(n)</code></td><td>教学驾驶舱待办</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
