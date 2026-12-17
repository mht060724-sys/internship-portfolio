import {
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Megaphone,
  TrendingUp,
  UserRoundCheck,
  Users,
} from 'lucide-react'
import { getAttentionQueue, getCourseAverage, getCourseProgress, getTopStudents } from '../lib/analytics'
import type { AppData, PageKey } from '../types'
import { Avatar, ProgressBar, StatusBadge } from '../components/ui'

interface DashboardProps {
  data: AppData
  onNavigate: (page: PageKey) => void
  onCompose: () => void
}

const trendWeeks = ['第8周', '第9周', '第10周', '第11周', '第12周', '第13周', '第14周']
const attendanceTrend = [93.8, 94.6, 95.2, 94.9, 96.1, 96.4, 96.8]
const homeworkTrend = [74, 78, 81, 79, 86, 88, 91]

function pointsFor(values: number[], min: number, max: number): string {
  return values
    .map((value, index) => {
      const x = 50 + index * 84
      const y = 176 - ((value - min) / (max - min)) * 126
      return `${x},${y}`
    })
    .join(' ')
}

export function Dashboard({ data, onNavigate, onCompose }: DashboardProps) {
  const attendance = 96.4
  const attention = getAttentionQueue(data)
  const topStudents = getTopStudents(data, 3)
  const unread = 17
  const pendingAssignmentCount = data.courses.reduce(
    (sum, course) => sum + course.assignments.filter((assignment) => assignment.status !== '已完成').length,
    0,
  )

  return (
    <div className="page dashboard-page">
      <section className="page-heading dashboard-heading">
        <div>
          <p className="eyebrow">
            <CalendarDays size={14} />
            2026 年 12 月 1 日 · 星期二
          </p>
          <h1>教学驾驶舱</h1>
          <p className="page-subtitle">聚合课堂、成绩与沟通数据，及时处理需要关注的教学事项。</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="button button-secondary" onClick={() => onNavigate('algorithms')}>
            <TrendingUp size={16} />
            查看算法指标
          </button>
          <button type="button" className="button button-primary" onClick={onCompose}>
            <Megaphone size={16} />
            发布通知
          </button>
        </div>
      </section>

      <section className="stat-grid" aria-label="核心教学指标">
        <article className="stat-card stat-card-green">
          <div className="stat-card-top">
            <span className="stat-icon"><Users size={20} /></span>
            <StatusBadge tone="success">规模达标</StatusBadge>
          </div>
          <div className="stat-value">{data.students.length}<small>名</small></div>
          <p>在册学生</p>
          <div className="stat-foot">
            <span><b>4</b> 门课程均超过 70 人</span>
            <span className="positive">100%</span>
          </div>
        </article>

        <article className="stat-card stat-card-amber">
          <div className="stat-card-top">
            <span className="stat-icon"><BookOpenCheck size={20} /></span>
            <StatusBadge tone="info">本学期</StatusBadge>
          </div>
          <div className="stat-value">{data.teachers.length}<small>名</small></div>
          <p>任课教师</p>
          <div className="stat-foot">
            <span>每门课程 <b>3</b> 名教师</span>
            <span className="positive">协同授课</span>
          </div>
        </article>

        <article className="stat-card stat-card-coral">
          <div className="stat-card-top">
            <span className="stat-icon"><UserRoundCheck size={20} /></span>
            <StatusBadge tone="success">+1.2%</StatusBadge>
          </div>
          <div className="stat-value">{attendance}<small>%</small></div>
          <p>平均出勤率</p>
          <div className="stat-foot">
            <span>较上周提升 <b>1.2%</b></span>
            <span className="positive">运行平稳</span>
          </div>
        </article>

        <article className="stat-card stat-card-blue">
          <div className="stat-card-top">
            <span className="stat-icon"><Clock3 size={20} /></span>
            <StatusBadge tone="warning">需处理</StatusBadge>
          </div>
          <div className="stat-value">{pendingAssignmentCount}<small>项</small></div>
          <p>待批改任务</p>
          <div className="stat-foot">
            <span>最晚截止 <b>12 月 8 日</b></span>
            <span className="warning-text">关注进度</span>
          </div>
        </article>
      </section>

      <section className="dashboard-main-grid">
        <article className="panel trend-panel">
          <header className="panel-header">
            <div>
              <h2>教学运行趋势</h2>
              <p>近七周出勤率与作业完成率</p>
            </div>
            <div className="chart-legend">
              <span><i className="legend-dot dot-green" />出勤率</span>
              <span><i className="legend-dot dot-amber" />作业完成率</span>
            </div>
          </header>
          <div className="chart-wrap">
            <svg className="line-chart" viewBox="0 0 600 220" role="img" aria-label="近七周教学运行趋势折线图">
              {[50, 92, 134, 176].map((y) => (
                <line key={y} x1="50" x2="554" y1={y} y2={y} className="chart-grid-line" />
              ))}
              <polygon
                points={`50,176 ${pointsFor(attendanceTrend, 70, 100)} 554,176`}
                className="chart-area chart-area-green"
              />
              <polyline points={pointsFor(homeworkTrend, 70, 100)} className="chart-line chart-line-amber" />
              <polyline points={pointsFor(attendanceTrend, 70, 100)} className="chart-line chart-line-green" />
              {attendanceTrend.map((value, index) => {
                const x = 50 + index * 84
                const y = 176 - ((value - 70) / 30) * 126
                return (
                  <g key={value + index}>
                    <circle cx={x} cy={y} r="4" className="chart-point-green" />
                    {index === attendanceTrend.length - 1 ? (
                      <g>
                        <rect x={x - 26} y={y - 34} rx="5" width="52" height="23" className="chart-tooltip-bg" />
                        <text x={x} y={y - 19} textAnchor="middle" className="chart-tooltip-text">{value}%</text>
                      </g>
                    ) : null}
                  </g>
                )
              })}
              {trendWeeks.map((week, index) => (
                <text key={week} x={50 + index * 84} y="205" textAnchor="middle" className="chart-axis-label">
                  {week}
                </text>
              ))}
            </svg>
          </div>
          <div className="chart-summary">
            <span className="summary-icon"><CheckCircle2 size={16} /></span>
            <p><b>第 14 周教学运行平稳</b>，出勤率连续三周保持在 96% 以上。</p>
          </div>
        </article>

        <article className="panel attention-panel">
          <header className="panel-header">
            <div>
              <h2>待关注事项</h2>
              <p>按优先级自动排序</p>
            </div>
            <span className="count-bubble">{attention.length}</span>
          </header>
          <div className="attention-list">
            {attention.map((item) => (
              <button
                type="button"
                className="attention-item"
                key={item.id}
                onClick={() => onNavigate(item.id === 'assignments' ? 'courses' : item.id === 'evaluation' ? 'teachers' : 'students')}
              >
                <span className={`attention-mark tone-${item.tone}`} />
                <span className="attention-copy">
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
          <button type="button" className="text-button panel-link" onClick={() => onNavigate('students')}>
            查看全部学生状态
            <ArrowRight size={15} />
          </button>
        </article>
      </section>

      <section className="dashboard-bottom-grid">
        <article className="panel course-progress-panel">
          <header className="panel-header">
            <div>
              <h2>课程运行概览</h2>
              <p>各课程平均分与作业进度</p>
            </div>
            <button type="button" className="text-button" onClick={() => onNavigate('courses')}>
              全部课程 <ArrowRight size={15} />
            </button>
          </header>
          <div className="course-overview-list">
            {data.courses.map((course) => {
              const average = getCourseAverage(course)
              const progress = getCourseProgress(course)
              return (
                <button
                  type="button"
                  className="course-overview-row"
                  key={course.id}
                  onClick={() => onNavigate('courses')}
                >
                  <span className="course-code-block" style={{ background: `${course.color}16`, color: course.color }}>
                    {course.code.slice(0, 2)}
                  </span>
                  <span className="course-overview-name">
                    <strong>{course.name}</strong>
                    <small>{course.studentIds.length} 名学生 · {course.teacherIds.length} 名教师</small>
                  </span>
                  <span className="overview-progress">
                    <span><small>作业进度</small><b>{progress}%</b></span>
                    <ProgressBar value={progress} color={course.color} />
                  </span>
                  <span className="course-average">
                    <small>平均分</small>
                    <strong>{average.toFixed(1)}</strong>
                  </span>
                  <ChevronRight size={16} />
                </button>
              )
            })}
          </div>
        </article>

        <article className="panel notification-preview-panel">
          <header className="panel-header">
            <div>
              <h2>近期通知</h2>
              <p>多渠道触达教师与学生</p>
            </div>
            <button type="button" className="icon-button" onClick={onCompose} aria-label="发布通知">
              <Megaphone size={17} />
            </button>
          </header>
          <div className="mini-notification-list">
            {data.notifications.slice(0, 3).map((notification) => (
              <button
                type="button"
                className="mini-notification"
                key={notification.id}
                onClick={() => onNavigate('notifications')}
              >
                <span className="notification-icon"><Megaphone size={16} /></span>
                <span>
                  <strong>{notification.title}</strong>
                  <small>{notification.audience} · {notification.sentAt}</small>
                </span>
                <em>{notification.readRate}%</em>
              </button>
            ))}
          </div>
          <div className="notification-footline">
            <span><span className="live-dot" /> 今日已送达 {unread * 12} 人次</span>
            <button type="button" className="text-button" onClick={() => onNavigate('notifications')}>通知中心</button>
          </div>
        </article>

        <article className="panel top-student-panel">
          <header className="panel-header">
            <div>
              <h2>学习表现</h2>
              <p>本学期绩点领先学生</p>
            </div>
            <button type="button" className="text-button" onClick={() => onNavigate('rankings')}>
              完整排行 <ArrowRight size={15} />
            </button>
          </header>
          <div className="top-student-list">
            {topStudents.map((student, index) => (
              <div className="top-student" key={student.id}>
                <span className="rank-number">{String(index + 1).padStart(2, '0')}</span>
                <Avatar name={student.name} size="sm" />
                <span>
                  <strong>{student.name}</strong>
                  <small>{student.className}</small>
                </span>
                <b>{student.gpa.toFixed(2)}</b>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  )
}
