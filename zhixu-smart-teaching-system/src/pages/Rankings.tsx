import { useMemo, useState } from 'react'
import {
  ArrowDownToLine,
  Award,
  BarChart3,
  ChevronUp,
  Crown,
  Medal,
  ShieldAlert,
  Star,
  Trophy,
} from 'lucide-react'
import { getRankingMeta, getRankingRows } from '../lib/analytics'
import type { AppData, RankingMetric } from '../types'
import { Avatar, Pagination, ProgressBar, StatusBadge } from '../components/ui'

interface RankingsProps {
  data: AppData
  onToast: (message: string) => void
}

const PAGE_SIZE = 12

const metricOptions: Array<{ value: RankingMetric; label: string; icon: typeof Trophy }> = [
  { value: 'gpa', label: '学习绩点', icon: Star },
  { value: 'grade', label: '课程成绩', icon: BarChart3 },
  { value: 'evaluation', label: '教师评教', icon: Award },
  { value: 'violation', label: '不良记录', icon: ShieldAlert },
]

export function Rankings({ data, onToast }: RankingsProps) {
  const [metric, setMetric] = useState<RankingMetric>('gpa')
  const [page, setPage] = useState(1)
  const ranking = useMemo(() => getRankingRows(metric, data), [data, metric])
  const meta = getRankingMeta(metric)
  const podium = ranking.slice(0, 3)
  const tableRows = ranking.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const maxValue = Math.max(...ranking.map((row) => row.value), 1)

  const changeMetric = (next: RankingMetric) => {
    setMetric(next)
    setPage(1)
  }

  const exportRanking = () => {
    const header = ['排名', meta.title, '姓名', '说明', meta.unit]
    const rows = ranking.map((row) => [row.rank, row.title, row.subtitle, row.detail, row.value])
    const csv = [header, ...rows].map((row) => row.join(',')).join('\n')
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${meta.title}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    onToast(`已导出${meta.title}`)
  }

  return (
    <div className="page rankings-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow"><Trophy size={14} />综合排行</p>
          <h1>教学数据排行</h1>
          <p className="page-subtitle">采用堆排序算法生成稳定排名，支持成绩、绩点、评教与不良记录排序。</p>
        </div>
        <button type="button" className="button button-secondary" onClick={exportRanking}>
          <ArrowDownToLine size={16} />
          导出当前排行
        </button>
      </section>

      <section className="ranking-metric-tabs">
        {metricOptions.map((option) => {
          const Icon = option.icon
          return (
            <button
              type="button"
              key={option.value}
              className={metric === option.value ? 'active' : ''}
              onClick={() => changeMetric(option.value)}
            >
              <Icon size={18} />
              <span><strong>{option.label}</strong><small>{getRankingMeta(option.value).description}</small></span>
            </button>
          )
        })}
      </section>

      <section className="ranking-highlight-grid">
        <article className="ranking-summary-panel">
          <span className="ranking-summary-icon">
            {metric === 'evaluation' ? <Award size={25} /> : metric === 'violation' ? <ShieldAlert size={25} /> : <Trophy size={25} />}
          </span>
          <div>
            <p>当前排行指标</p>
            <h2>{meta.title}</h2>
            <span>{meta.description} · 共 {ranking.length} 条数据</span>
          </div>
          <div className="ranking-algorithm-chip">
            <BarChart3 size={16} />
            堆排序
            <b>O(n log n)</b>
          </div>
        </article>

        {podium.map((row, index) => (
          <article className={`podium-card podium-${index + 1}`} key={row.id}>
            <span className="podium-rank">
              {index === 0 ? <Crown size={18} /> : <Medal size={17} />}
              TOP {index + 1}
            </span>
            <Avatar name={row.title} size="lg" />
            <div><strong>{row.title}</strong><small>{row.subtitle}</small></div>
            <span className="podium-value">{row.value.toFixed(metric === 'gpa' ? 2 : 1)}<small>{meta.unit}</small></span>
          </article>
        ))}
      </section>

      <section className="ranking-content-grid">
        <article className="panel ranking-table-panel">
          <header className="panel-header">
            <div><h2>完整排名</h2><p>排名相同时保持数据稳定顺序</p></div>
            <StatusBadge tone={metric === 'violation' ? 'danger' : 'success'}>
              {metric === 'violation' ? '数值越高越需关注' : '数值由高到低'}
            </StatusBadge>
          </header>
          <div className="table-scroll">
            <table className="data-table ranking-table">
              <thead>
                <tr>
                  <th>排名</th>
                  <th>对象</th>
                  <th>指标值</th>
                  <th>相对表现</th>
                  <th>详情</th>
                  <th>趋势</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row) => (
                  <tr key={row.id}>
                    <td><span className={`table-rank ${row.rank <= 3 ? 'top-rank' : ''}`}>{row.rank}</span></td>
                    <td>
                      <span className="person-cell">
                        <Avatar name={row.title} size="sm" />
                        <span><strong>{row.title}</strong><small>{row.subtitle}</small></span>
                      </span>
                    </td>
                    <td><strong className={metric === 'violation' && row.value > 0 ? 'danger-copy' : 'score-emphasis'}>{row.value.toFixed(metric === 'gpa' ? 2 : 1)}</strong><small className="unit-label"> {meta.unit}</small></td>
                    <td>
                      <span className="ranking-bar">
                        <ProgressBar
                          value={(row.value / maxValue) * 100}
                          color={metric === 'violation' ? '#b95748' : row.rank <= 3 ? '#bb7839' : '#287b61'}
                        />
                      </span>
                    </td>
                    <td className="muted-cell">{row.detail}</td>
                    <td>
                      {row.trend > 0 ? (
                        <span className="trend-positive"><ChevronUp size={14} /> 上升</span>
                      ) : row.trend < 0 ? (
                        <span className="trend-negative"><ShieldAlert size={13} /> 关注</span>
                      ) : (
                        <span className="trend-neutral">持平</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} total={ranking.length} onChange={setPage} />
        </article>

        <aside className="ranking-side">
          <article className="panel algorithm-explainer">
            <header><h2>排序过程</h2><span>Priority</span></header>
            <div className="algorithm-steps">
              <span><b>01</b><p>读取对象与指标字段</p></span>
              <span><b>02</b><p>原地构建最大堆结构</p></span>
              <span><b>03</b><p>依次交换堆顶并调整</p></span>
              <span><b>04</b><p>输出有序排名结果</p></span>
            </div>
            <div className="complexity-box">
              <span><small>时间复杂度</small><strong>O(n log n)</strong></span>
              <span><small>空间复杂度</small><strong>O(1)</strong></span>
            </div>
          </article>
          <article className="panel ranking-insight">
            <header><h2>数据观察</h2></header>
            <p>
              {metric === 'violation'
                ? `当前共有 ${ranking.filter((row) => row.value > 0).length} 名学生存在不良记录，${ranking[0]?.title ?? '暂无学生'}记录严重度最高。`
                : `${meta.title}首位为 ${ranking[0]?.title ?? '暂无数据'}，指标值 ${ranking[0]?.value.toFixed(metric === 'gpa' ? 2 : 1) ?? '0'} ${meta.unit}。`}
            </p>
            <div className="insight-footer"><Star size={14} /> 数据更新于 12 月 1 日 16:40</div>
          </article>
        </aside>
      </section>
    </div>
  )
}
