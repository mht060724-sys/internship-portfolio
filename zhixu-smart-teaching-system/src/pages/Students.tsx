import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowDownToLine,
  Award,
  BookOpenCheck,
  ChevronRight,
  CircleAlert,
  FilePenLine,
  GraduationCap,
  Mail,
  Medal,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  UserRoundPlus,
  Users,
} from 'lucide-react'
import { getStudentCourseRecords } from '../lib/analytics'
import type { Achievement, AppData, Student, Violation } from '../types'
import { Avatar, EmptyState, Modal, Pagination, ProgressBar, StatusBadge } from '../components/ui'

interface StudentsProps {
  data: AppData
  addStudent: (
    input: Pick<Student, 'name' | 'studentNo' | 'className' | 'major' | 'email' | 'phone'>,
  ) => Student
  addAchievement: (studentId: string, category: 'awards' | 'competitions' | 'exchanges', item: Achievement) => void
  addViolation: (studentId: string, item: Violation) => void
  onToast: (message: string) => void
}

type StudentView = 'detail' | 'create' | 'achievement' | 'violation' | null
type StudentFilter = 'all' | 'attention' | 'awards' | 'violations'

const PAGE_SIZE = 12

const initialCreateForm = {
  name: '',
  studentNo: '',
  className: '计算机 2301',
  major: '计算机科学与技术',
  email: '',
  phone: '',
}

const initialAchievementForm = {
  category: 'awards' as 'awards' | 'competitions' | 'exchanges',
  title: '',
  level: '校级',
  date: '2026-12-01',
  description: '',
}

const initialViolationForm = {
  title: '',
  severity: '1' as '1' | '2' | '3',
  date: '2026-12-01',
  description: '',
}

export function Students({ data, addStudent, addAchievement, addViolation, onToast }: StudentsProps) {
  const [query, setQuery] = useState('')
  const [classFilter, setClassFilter] = useState('全部班级')
  const [filter, setFilter] = useState<StudentFilter>('all')
  const [sortKey, setSortKey] = useState<'gpa' | 'no' | 'name'>('gpa')
  const [page, setPage] = useState(1)
  const [activeView, setActiveView] = useState<StudentView>(null)
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const [createForm, setCreateForm] = useState(initialCreateForm)
  const [achievementForm, setAchievementForm] = useState(initialAchievementForm)
  const [violationForm, setViolationForm] = useState(initialViolationForm)

  const selectedStudent = data.students.find((student) => student.id === selectedStudentId)
  const classes = ['全部班级', ...new Set(data.students.map((student) => student.className))]
  const averageGpa =
    data.students.reduce((sum, student) => sum + student.gpa, 0) / Math.max(1, data.students.length)
  const attentionCount = data.students.filter((student) => student.status === '重点关注').length
  const awardCount =
    data.students.reduce((sum, student) => sum + student.awards.length, 0) +
    data.students.reduce((sum, student) => sum + student.competitions.length, 0)
  const violationCount = data.students.reduce((sum, student) => sum + student.violations.length, 0)

  const filteredStudents = useMemo(() => {
    return data.students
      .filter((student) => {
        const keyword = query.trim().toLowerCase()
        const matchesQuery =
          !keyword ||
          student.name.toLowerCase().includes(keyword) ||
          student.studentNo.toLowerCase().includes(keyword) ||
          student.email.toLowerCase().includes(keyword)
        const matchesClass = classFilter === '全部班级' || student.className === classFilter
        const matchesFilter =
          filter === 'all' ||
          (filter === 'attention' && student.status === '重点关注') ||
          (filter === 'awards' && (student.awards.length > 0 || student.competitions.length > 0)) ||
          (filter === 'violations' && student.violations.length > 0)
        return matchesQuery && matchesClass && matchesFilter
      })
      .sort((a, b) => {
        if (sortKey === 'no') return a.studentNo.localeCompare(b.studentNo)
        if (sortKey === 'name') return a.name.localeCompare(b.name, 'zh-CN')
        return b.gpa - a.gpa
      })
  }, [classFilter, data.students, filter, query, sortKey])

  const pagedStudents = filteredStudents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const openDetail = (studentId: string) => {
    setSelectedStudentId(studentId)
    setActiveView('detail')
  }

  const changeFilter = (nextFilter: StudentFilter) => {
    setFilter(nextFilter)
    setPage(1)
  }

  const handleCreateStudent = (event: FormEvent) => {
    event.preventDefault()
    if (!createForm.name.trim() || !createForm.studentNo.trim()) {
      onToast('请填写学生姓名和学号')
      return
    }
    if (data.students.some((student) => student.studentNo === createForm.studentNo.trim())) {
      onToast('该学号已存在')
      return
    }
    const student = addStudent({
      ...createForm,
      name: createForm.name.trim(),
      studentNo: createForm.studentNo.trim(),
      email: createForm.email.trim() || `${createForm.studentNo.trim()}@campus.edu.cn`,
      phone: createForm.phone.trim() || '待补充',
    })
    setCreateForm(initialCreateForm)
    setActiveView(null)
    setSelectedStudentId(student.id)
    onToast(`已添加学生 ${student.name}，并加入 4 门课程`)
  }

  const handleAddAchievement = (event: FormEvent) => {
    event.preventDefault()
    if (!selectedStudent || !achievementForm.title.trim()) {
      onToast('请填写记录标题')
      return
    }
    addAchievement(selectedStudent.id, achievementForm.category, {
      id: `achievement-${Date.now()}`,
      title: achievementForm.title.trim(),
      level: achievementForm.level,
      date: achievementForm.date,
      description: achievementForm.description.trim() || '未填写补充说明。',
    })
    setAchievementForm(initialAchievementForm)
    setActiveView('detail')
    onToast(`已为 ${selectedStudent.name} 添加成长记录`)
  }

  const handleAddViolation = (event: FormEvent) => {
    event.preventDefault()
    if (!selectedStudent || !violationForm.title.trim()) {
      onToast('请填写记录标题')
      return
    }
    addViolation(selectedStudent.id, {
      id: `violation-${Date.now()}`,
      title: violationForm.title.trim(),
      severity: Number(violationForm.severity) as 1 | 2 | 3,
      date: violationForm.date,
      description: violationForm.description.trim() || '未填写补充说明。',
    })
    setViolationForm(initialViolationForm)
    setActiveView('detail')
    onToast(`已记录 ${selectedStudent.name} 的不良行为`)
  }

  const exportStudents = () => {
    const header = ['学号', '姓名', '班级', '专业', 'GPA', '学分', '奖励数', '竞赛数', '不良记录数', '状态']
    const rows = filteredStudents.map((student) => [
      student.studentNo,
      student.name,
      student.className,
      student.major,
      student.gpa.toFixed(2),
      student.credits,
      student.awards.length,
      student.competitions.length,
      student.violations.length,
      student.status,
    ])
    const csv = [header, ...rows].map((row) => row.join(',')).join('\n')
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = '学生综合信息表.csv'
    anchor.click()
    URL.revokeObjectURL(url)
    onToast(`已导出 ${filteredStudents.length} 条学生记录`)
  }

  const closeAll = () => {
    setActiveView(null)
    setSelectedStudentId(null)
  }

  return (
    <div className="page students-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow"><Users size={14} />学生中心</p>
          <h1>学生成长档案</h1>
          <p className="page-subtitle">查阅课程成绩、绩点与奖惩记录，形成完整的学习成长画像。</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="button button-secondary" onClick={exportStudents}>
            <ArrowDownToLine size={16} />
            导出学生数据
          </button>
          <button type="button" className="button button-primary" onClick={() => setActiveView('create')}>
            <UserRoundPlus size={16} />
            新增学生
          </button>
        </div>
      </section>

      <section className="student-summary-grid">
        <article className="mini-stat">
          <span className="mini-stat-icon mint"><Users size={19} /></span>
          <span><small>在册学生</small><strong>{data.students.length}</strong></span>
          <em>4 个教学班</em>
        </article>
        <article className="mini-stat">
          <span className="mini-stat-icon blue"><GraduationCap size={19} /></span>
          <span><small>平均绩点</small><strong>{averageGpa.toFixed(2)}</strong></span>
          <em className="positive">较上学期 +0.08</em>
        </article>
        <article className="mini-stat">
          <span className="mini-stat-icon amber"><Medal size={19} /></span>
          <span><small>获奖与竞赛</small><strong>{awardCount}</strong></span>
          <em>本学年累计</em>
        </article>
        <article className="mini-stat">
          <span className="mini-stat-icon coral"><ShieldAlert size={19} /></span>
          <span><small>重点关注</small><strong>{attentionCount}</strong></span>
          <em>{violationCount} 条不良记录</em>
        </article>
      </section>

      <section className="panel filter-panel">
        <div className="filter-row">
          <div className="filter-tabs">
            {[
              ['all', '全部学生', data.students.length],
              ['attention', '重点关注', attentionCount],
              ['awards', '获奖记录', data.students.filter((student) => student.awards.length || student.competitions.length).length],
              ['violations', '不良记录', data.students.filter((student) => student.violations.length).length],
            ].map(([value, label, count]) => (
              <button
                type="button"
                key={String(value)}
                className={filter === value ? 'active' : ''}
                onClick={() => changeFilter(value as StudentFilter)}
              >
                {label}
                <span>{count}</span>
              </button>
            ))}
          </div>
          <div className="filter-actions">
            <label className="table-search">
              <Search size={15} />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setPage(1)
                }}
                placeholder="姓名、学号或邮箱"
              />
            </label>
            <select
              value={classFilter}
              onChange={(event) => {
                setClassFilter(event.target.value)
                setPage(1)
              }}
              aria-label="按班级筛选"
            >
              {classes.map((className) => <option key={className}>{className}</option>)}
            </select>
            <select
              value={sortKey}
              onChange={(event) => {
                setSortKey(event.target.value as typeof sortKey)
                setPage(1)
              }}
              aria-label="排序方式"
            >
              <option value="gpa">按绩点降序</option>
              <option value="no">按学号升序</option>
              <option value="name">按姓名排序</option>
            </select>
          </div>
        </div>

        {pagedStudents.length > 0 ? (
          <div className="table-scroll">
            <table className="data-table student-table">
              <thead>
                <tr>
                  <th>学生</th>
                  <th>班级 / 专业</th>
                  <th>绩点</th>
                  <th>学分</th>
                  <th>成长记录</th>
                  <th>不良记录</th>
                  <th>状态</th>
                  <th className="align-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {pagedStudents.map((student) => (
                  <tr key={student.id} className={student.status === '重点关注' ? 'attention-row' : ''}>
                    <td>
                      <span className="person-cell">
                        <Avatar name={student.name} />
                        <span><strong>{student.name}</strong><small>{student.studentNo}</small></span>
                      </span>
                    </td>
                    <td><span className="cell-stack"><strong>{student.className}</strong><small>{student.major}</small></span></td>
                    <td>
                      <span className="gpa-cell">
                        <strong>{student.gpa.toFixed(2)}</strong>
                        <ProgressBar value={(student.gpa / 4) * 100} color={student.gpa < 2.3 ? '#b95748' : '#287b61'} />
                      </span>
                    </td>
                    <td>{student.credits}</td>
                    <td>
                      <span className="record-counts">
                        {student.awards.length > 0 ? <span className="award-count"><Award size={13} />{student.awards.length}</span> : null}
                        {student.competitions.length > 0 ? <span className="competition-count"><Star size={13} />{student.competitions.length}</span> : null}
                        {student.exchanges.length > 0 ? <span className="exchange-count"><Sparkles size={13} />{student.exchanges.length}</span> : null}
                        {student.awards.length + student.competitions.length + student.exchanges.length === 0 ? <span className="muted-cell">暂无</span> : null}
                      </span>
                    </td>
                    <td>
                      {student.violations.length > 0 ? (
                        <span className="violation-count"><CircleAlert size={14} />{student.violations.length} 条</span>
                      ) : (
                        <span className="clean-label">无</span>
                      )}
                    </td>
                    <td>
                      <StatusBadge tone={student.status === '重点关注' ? 'danger' : 'success'}>
                        {student.status}
                      </StatusBadge>
                    </td>
                    <td className="align-right">
                      <button type="button" className="table-action" onClick={() => openDetail(student.id)}>
                        查看档案 <ChevronRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="没有匹配的学生" description="尝试调整关键词、班级或筛选条件。" />
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={filteredStudents.length} onChange={setPage} />
      </section>

      <Modal
        open={activeView === 'detail'}
        title="学生成长档案"
        description={selectedStudent ? `${selectedStudent.studentNo} · ${selectedStudent.className}` : ''}
        size="lg"
        onClose={closeAll}
        footer={
          <>
            <button
              type="button"
              className="button button-ghost"
              onClick={() => setActiveView('violation')}
            >
              <ShieldAlert size={15} /> 记不良记录
            </button>
            <button type="button" className="button button-primary" onClick={() => setActiveView('achievement')}>
              <Plus size={15} /> 添加成长记录
            </button>
          </>
        }
      >
        {selectedStudent ? <StudentProfile data={data} student={selectedStudent} /> : null}
      </Modal>

      <Modal
        open={activeView === 'create'}
        title="新增学生"
        description="创建后会自动加入本学期 4 门课程。"
        onClose={closeAll}
        footer={
          <>
            <button type="button" className="button button-ghost" onClick={closeAll}>取消</button>
            <button type="submit" form="create-student-form" className="button button-primary">确认新增</button>
          </>
        }
      >
        <form id="create-student-form" className="form-stack" onSubmit={handleCreateStudent}>
          <div className="form-grid form-grid-2">
            <label className="form-field"><span>姓名</span><input required value={createForm.name} onChange={(event) => setCreateForm({ ...createForm, name: event.target.value })} placeholder="例如：林知夏" /></label>
            <label className="form-field"><span>学号</span><input required value={createForm.studentNo} onChange={(event) => setCreateForm({ ...createForm, studentNo: event.target.value })} placeholder="例如：2023010185" /></label>
            <label className="form-field"><span>班级</span><select value={createForm.className} onChange={(event) => setCreateForm({ ...createForm, className: event.target.value })}><option>计算机 2301</option><option>计算机 2302</option></select></label>
            <label className="form-field"><span>专业</span><select value={createForm.major} onChange={(event) => setCreateForm({ ...createForm, major: event.target.value })}><option>计算机科学与技术</option><option>软件工程</option></select></label>
            <label className="form-field"><span>邮箱</span><input type="email" value={createForm.email} onChange={(event) => setCreateForm({ ...createForm, email: event.target.value })} placeholder="留空则自动生成" /></label>
            <label className="form-field"><span>手机号</span><input value={createForm.phone} onChange={(event) => setCreateForm({ ...createForm, phone: event.target.value })} placeholder="用于短信通知" /></label>
          </div>
        </form>
      </Modal>

      <Modal
        open={activeView === 'achievement'}
        title="添加成长记录"
        description={`${selectedStudent?.name ?? ''} · 奖励、竞赛或学术交流`}
        onClose={() => setActiveView('detail')}
        footer={
          <>
            <button type="button" className="button button-ghost" onClick={() => setActiveView('detail')}>取消</button>
            <button type="submit" form="achievement-form" className="button button-primary">保存记录</button>
          </>
        }
      >
        <form id="achievement-form" className="form-stack" onSubmit={handleAddAchievement}>
          <div className="form-grid form-grid-2">
            <label className="form-field">
              <span>记录类型</span>
              <select value={achievementForm.category} onChange={(event) => setAchievementForm({ ...achievementForm, category: event.target.value as typeof achievementForm.category })}>
                <option value="awards">奖励荣誉</option>
                <option value="competitions">学科竞赛</option>
                <option value="exchanges">学术交流</option>
              </select>
            </label>
            <label className="form-field"><span>日期</span><input type="date" value={achievementForm.date} onChange={(event) => setAchievementForm({ ...achievementForm, date: event.target.value })} /></label>
          </div>
          <label className="form-field"><span>记录标题</span><input required value={achievementForm.title} onChange={(event) => setAchievementForm({ ...achievementForm, title: event.target.value })} placeholder="例如：蓝桥杯省赛一等奖" /></label>
          <label className="form-field"><span>级别</span><select value={achievementForm.level} onChange={(event) => setAchievementForm({ ...achievementForm, level: event.target.value })}><option>国家级</option><option>省级</option><option>校级</option><option>院级</option><option>学术交流</option></select></label>
          <label className="form-field"><span>说明</span><textarea rows={3} value={achievementForm.description} onChange={(event) => setAchievementForm({ ...achievementForm, description: event.target.value })} placeholder="记录获奖情况、个人贡献或交流成果" /></label>
        </form>
      </Modal>

      <Modal
        open={activeView === 'violation'}
        title="记录不良行为"
        description={`${selectedStudent?.name ?? ''} · 记录将参与严重度排序`}
        onClose={() => setActiveView('detail')}
        footer={
          <>
            <button type="button" className="button button-ghost" onClick={() => setActiveView('detail')}>取消</button>
            <button type="submit" form="violation-form" className="button button-danger">确认记录</button>
          </>
        }
      >
        <form id="violation-form" className="form-stack" onSubmit={handleAddViolation}>
          <div className="form-grid form-grid-2">
            <label className="form-field"><span>记录标题</span><input required value={violationForm.title} onChange={(event) => setViolationForm({ ...violationForm, title: event.target.value })} placeholder="例如：无故缺勤" /></label>
            <label className="form-field"><span>日期</span><input type="date" value={violationForm.date} onChange={(event) => setViolationForm({ ...violationForm, date: event.target.value })} /></label>
          </div>
          <label className="form-field">
            <span>严重程度</span>
            <select value={violationForm.severity} onChange={(event) => setViolationForm({ ...violationForm, severity: event.target.value as typeof violationForm.severity })}>
              <option value="1">1 级 · 一般提醒</option>
              <option value="2">2 级 · 需要跟进</option>
              <option value="3">3 级 · 重点关注</option>
            </select>
          </label>
          <label className="form-field"><span>情况说明</span><textarea rows={3} value={violationForm.description} onChange={(event) => setViolationForm({ ...violationForm, description: event.target.value })} placeholder="记录事实、已采取措施与后续跟进计划" /></label>
        </form>
      </Modal>
    </div>
  )
}

function StudentProfile({ data, student }: { data: AppData; student: Student }) {
  const courseRecords = getStudentCourseRecords(data, student.id)
  const allRecords = [
    ...student.awards.map((item) => ({ ...item, kind: '奖励荣誉' })),
    ...student.competitions.map((item) => ({ ...item, kind: '学科竞赛' })),
    ...student.exchanges.map((item) => ({ ...item, kind: '学术交流' })),
  ]

  return (
    <div className="student-profile">
      <div className="profile-hero">
        <Avatar name={student.name} size="xl" />
        <div className="profile-identity">
          <span>
            <h3>{student.name}</h3>
            <StatusBadge tone={student.status === '重点关注' ? 'danger' : 'success'}>{student.status}</StatusBadge>
          </span>
          <p>{student.studentNo} · {student.className} · {student.gender}</p>
          <small><Mail size={13} /> {student.email}</small>
        </div>
        <div className="profile-gpa">
          <small>综合 GPA</small>
          <strong>{student.gpa.toFixed(2)}</strong>
          <span>/ 4.00</span>
        </div>
      </div>

      <div className="profile-stats">
        <span><small>已修学分</small><strong>{student.credits}</strong></span>
        <span><small>奖励荣誉</small><strong>{student.awards.length}</strong></span>
        <span><small>竞赛成果</small><strong>{student.competitions.length}</strong></span>
        <span><small>不良记录</small><strong className={student.violations.length ? 'danger-copy' : ''}>{student.violations.length}</strong></span>
      </div>

      <section className="profile-section">
        <header><h4><BookOpenCheck size={17} />课程成绩</h4><span>{courseRecords.length} 门课程</span></header>
        <div className="profile-course-grid">
          {courseRecords.map(({ course, grade }) => (
            <article className="profile-course" key={course.id}>
              <span className="profile-course-code" style={{ color: course.color, background: `${course.color}16` }}>{course.code}</span>
              <span className="profile-course-name"><strong>{course.shortName}</strong><small>{course.credits} 学分</small></span>
              <span className="profile-score"><strong>{grade.total}</strong><StatusBadge tone={grade.total >= 85 ? 'success' : grade.total >= 60 ? 'warning' : 'danger'}>{grade.letter}</StatusBadge></span>
            </article>
          ))}
        </div>
      </section>

      <div className="profile-two-column">
        <section className="profile-section">
          <header><h4><Award size={17} />成长记录</h4><span>{allRecords.length} 条</span></header>
          <div className="record-timeline">
            {allRecords.length ? allRecords.map((record, index) => (
              <article className="timeline-item" key={`${record.id}-${index}`}>
                <span className="timeline-dot record"><Star size={12} /></span>
                <div><strong>{record.title}</strong><p>{record.kind} · {record.level}</p><small>{record.date} · {record.description}</small></div>
              </article>
            )) : <p className="profile-empty">暂无奖励、竞赛或学术交流记录</p>}
          </div>
        </section>

        <section className="profile-section">
          <header><h4><ShieldAlert size={17} />不良记录</h4><span>{student.violations.length} 条</span></header>
          <div className="record-timeline">
            {student.violations.length ? student.violations.map((record) => (
              <article className="timeline-item" key={record.id}>
                <span className="timeline-dot violation"><CircleAlert size={12} /></span>
                <div><strong>{record.title}</strong><p>严重度 <b>{record.severity} 级</b></p><small>{record.date} · {record.description}</small></div>
              </article>
            )) : <p className="profile-empty"><FilePenLine size={15} /> 当前没有不良记录</p>}
          </div>
        </section>
      </div>
    </div>
  )
}
