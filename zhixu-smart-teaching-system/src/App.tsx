import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Bell,
  BookOpen,
  BookOpenCheck,
  Braces,
  CalendarDays,
  ChevronDown,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Send,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import './App.css'
import { SearchBar } from './components/SearchBar'
import { Avatar, Modal, StatusBadge, Toast } from './components/ui'
import { useAppData } from './hooks/useAppData'
import { buildSearchEngine, getCourseAverage } from './lib/analytics'
import { Algorithms } from './pages/Algorithms'
import { Courses } from './pages/Courses'
import { Dashboard } from './pages/Dashboard'
import { Notifications } from './pages/Notifications'
import { Rankings } from './pages/Rankings'
import { Students } from './pages/Students'
import { Teachers } from './pages/Teachers'
import type { PageKey, SearchItem } from './types'

const navigation = [
  { value: 'dashboard' as const, label: '教学驾驶舱', icon: LayoutDashboard },
  { value: 'courses' as const, label: '课程与课堂', icon: BookOpenCheck },
  { value: 'students' as const, label: '学生档案', icon: Users },
  { value: 'teachers' as const, label: '教师管理', icon: GraduationCap },
  { value: 'rankings' as const, label: '综合排行', icon: Trophy },
  { value: 'notifications' as const, label: '通知中心', icon: Send },
]

const pageTitles: Record<PageKey, string> = {
  dashboard: '教学驾驶舱',
  courses: '课程与课堂',
  students: '学生档案',
  teachers: '教师管理',
  rankings: '综合排行',
  notifications: '通知中心',
  algorithms: '算法与数据',
}

function App() {
  const {
    data,
    updateGrade,
    updateAssignmentSubmissions,
    addStudent,
    addAchievement,
    addViolation,
    addNotification,
    resetData,
  } = useAppData()
  const [page, setPage] = useState<PageKey>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchSelection, setSearchSelection] = useState<SearchItem | null>(null)
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'danger' } | null>(null)
  const searchEngine = useMemo(() => buildSearchEngine(data), [data])

  const notify = useCallback((message: string, tone: 'success' | 'danger' = 'success') => {
    setToast({ message, tone })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  const navigate = (next: PageKey) => {
    setPage(next)
    setSidebarOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const compose = () => navigate('notifications')

  const selectedEntity = useMemo(() => {
    if (!searchSelection) return null
    const rawId = searchSelection.id.split(':')[1]
    if (searchSelection.type === 'student') {
      return data.students.find((student) => student.id === rawId) ?? null
    }
    if (searchSelection.type === 'teacher') {
      return data.teachers.find((teacher) => teacher.id === rawId) ?? null
    }
    return data.courses.find((course) => course.id === rawId) ?? null
  }, [data, searchSelection])

  const openSearchTarget = () => {
    if (!searchSelection) return
    navigate(
      searchSelection.type === 'student'
        ? 'students'
        : searchSelection.type === 'teacher'
          ? 'teachers'
          : 'courses',
    )
    setSearchSelection(null)
  }

  return (
    <div className="app-shell">
      {sidebarOpen ? <button type="button" className="sidebar-scrim" onClick={() => setSidebarOpen(false)} aria-label="关闭导航" /> : null}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <span className="brand-mark">知</span>
          <span className="brand-copy">
            <strong>知序</strong>
            <small>智慧教学管理</small>
          </span>
          <button type="button" className="sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="关闭侧边栏">
            <X size={18} />
          </button>
        </div>

        <div className="semester-card">
          <span className="semester-icon"><CalendarDays size={16} /></span>
          <span><small>当前学期</small><strong>2026-2027 第一学期</strong></span>
          <ChevronDown size={14} />
        </div>

        <nav className="sidebar-nav" aria-label="主导航">
          <span className="nav-label">教学工作台</span>
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <button
                type="button"
                key={item.value}
                className={page === item.value ? 'active' : ''}
                onClick={() => navigate(item.value)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.value === 'notifications' ? <em>2</em> : null}
              </button>
            )
          })}
        </nav>

        <nav className="sidebar-nav sidebar-nav-secondary" aria-label="系统导航">
          <span className="nav-label">系统能力</span>
          <button type="button" className={page === 'algorithms' ? 'active' : ''} onClick={() => navigate('algorithms')}>
            <Braces size={18} />
            <span>算法与数据</span>
          </button>
        </nav>

        <div className="sidebar-insight">
          <span className="insight-label"><span className="live-dot" />系统运行正常</span>
          <strong>4 门课程全部达标</strong>
          <p>84 名学生 · 12 名教师</p>
          <button type="button" onClick={() => navigate('algorithms')}>
            查看数据指标 <ArrowRight size={14} />
          </button>
        </div>

        <div className="sidebar-user">
          <Avatar name="教务管理员" size="sm" color="#b78350" />
          <span><strong>教务管理员</strong><small>计算机学院</small></span>
          <ChevronDown size={14} />
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="mobile-menu-button" onClick={() => setSidebarOpen(true)} aria-label="打开导航">
              <Menu size={20} />
            </button>
            <div className="breadcrumb">
              <span>教务工作台</span>
              <i>/</i>
              <strong>{pageTitles[page]}</strong>
            </div>
          </div>
          <div className="topbar-center">
            <SearchBar engine={searchEngine} onSelect={setSearchSelection} />
          </div>
          <div className="topbar-right">
            <span className="date-chip"><CalendarDays size={14} />12 月 1 日</span>
            <button type="button" className="topbar-icon-button" onClick={() => navigate('notifications')} aria-label="打开通知中心">
              <Bell size={18} />
              <span className="notification-dot" />
            </button>
            <span className="topbar-divider" />
            <button type="button" className="topbar-avatar" aria-label="账户菜单">
              <Avatar name="教务管理员" size="sm" color="#b78350" />
              <span><strong>教务管理员</strong><small>管理员</small></span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>

        <main className="main-content">
          {page === 'dashboard' ? <Dashboard data={data} onNavigate={navigate} onCompose={compose} /> : null}
          {page === 'courses' ? (
            <Courses
              data={data}
              updateGrade={updateGrade}
              updateAssignmentSubmissions={updateAssignmentSubmissions}
              onToast={notify}
            />
          ) : null}
          {page === 'students' ? (
            <Students
              data={data}
              addStudent={addStudent}
              addAchievement={addAchievement}
              addViolation={addViolation}
              onToast={notify}
            />
          ) : null}
          {page === 'teachers' ? <Teachers data={data} /> : null}
          {page === 'rankings' ? <Rankings data={data} onToast={notify} /> : null}
          {page === 'notifications' ? (
            <Notifications data={data} addNotification={addNotification} onToast={notify} />
          ) : null}
          {page === 'algorithms' ? (
            <Algorithms data={data} onToast={notify} resetData={resetData} />
          ) : null}
        </main>
      </div>

      <Modal
        open={Boolean(searchSelection && selectedEntity)}
        title="全局精确检索结果"
        description="哈希索引命中，可继续进入对应管理页面"
        onClose={() => setSearchSelection(null)}
        footer={
          <>
            <button type="button" className="button button-ghost" onClick={() => setSearchSelection(null)}>关闭</button>
            <button type="button" className="button button-primary" onClick={openSearchTarget}>
              打开管理页 <ArrowRight size={15} />
            </button>
          </>
        }
      >
        {searchSelection && selectedEntity ? (
          <div className="search-detail-card">
            <span className={`search-detail-icon type-${searchSelection.type}`}>
              {searchSelection.type === 'student' ? <Users size={22} /> : searchSelection.type === 'teacher' ? <GraduationCap size={22} /> : <BookOpen size={22} />}
            </span>
            <div>
              <span className="search-detail-title">
                <h3>{searchSelection.title}</h3>
                <StatusBadge tone="info">
                  {searchSelection.type === 'student' ? '学生' : searchSelection.type === 'teacher' ? '教师' : '课程'}
                </StatusBadge>
              </span>
              <p>{searchSelection.subtitle}</p>
              {'studentNo' in selectedEntity ? (
                <div className="search-detail-grid">
                  <span><small>专业</small><strong>{selectedEntity.major}</strong></span>
                  <span><small>综合绩点</small><strong>{selectedEntity.gpa.toFixed(2)}</strong></span>
                  <span><small>状态</small><strong>{selectedEntity.status}</strong></span>
                </div>
              ) : 'teacherNo' in selectedEntity ? (
                <div className="search-detail-grid">
                  <span><small>部门</small><strong>{selectedEntity.department}</strong></span>
                  <span><small>授课效果</small><strong>{selectedEntity.evaluation.toFixed(1)}</strong></span>
                  <span><small>研究方向</small><strong>{selectedEntity.direction}</strong></span>
                </div>
              ) : (
                <div className="search-detail-grid">
                  <span><small>选课人数</small><strong>{selectedEntity.studentIds.length}</strong></span>
                  <span><small>任课教师</small><strong>{selectedEntity.teacherIds.length}</strong></span>
                  <span><small>课程均分</small><strong>{getCourseAverage(selectedEntity).toFixed(1)}</strong></span>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {toast ? <Toast message={toast.message} tone={toast.tone} /> : null}
    </div>
  )
}

export default App
