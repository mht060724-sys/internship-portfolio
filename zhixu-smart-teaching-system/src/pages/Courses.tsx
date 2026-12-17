import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowDownToLine,
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  FileCheck2,
  MapPin,
  Save,
  Search,
  Users,
} from 'lucide-react'
import { getCourseAverage, getCourseProgress } from '../lib/analytics'
import type { AppData, Assignment, AssignmentSubmission, GradeRecord } from '../types'
import { Avatar, EmptyState, Modal, Pagination, ProgressBar, StatusBadge } from '../components/ui'

type CourseTab = 'grades' | 'assignments' | 'attendance'

interface CoursesProps {
  data: AppData
  updateGrade: (
    courseId: string,
    studentId: string,
    scores: Pick<GradeRecord, 'usual' | 'midterm' | 'final'>,
  ) => void
  updateAssignmentSubmissions: (
    courseId: string,
    assignmentId: string,
    submissions: AssignmentSubmission[],
  ) => void
  onToast: (message: string) => void
}

const PAGE_SIZE = 10

function letterTone(letter: string): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  if (letter.startsWith('A')) return 'success'
  if (letter.startsWith('B')) return 'info'
  if (letter.startsWith('C')) return 'warning'
  if (letter === 'F') return 'danger'
  return 'neutral'
}

export function Courses({ data, updateGrade, updateAssignmentSubmissions, onToast }: CoursesProps) {
  const [selectedCourseId, setSelectedCourseId] = useState(data.courses[0]?.id ?? '')
  const [tab, setTab] = useState<CourseTab>('grades')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [editStudentId, setEditStudentId] = useState<string | null>(null)
  const [form, setForm] = useState({ usual: 0, midterm: 0, final: 0 })
  const [activeAssignmentId, setActiveAssignmentId] = useState<string | null>(null)
  const [assignmentQuery, setAssignmentQuery] = useState('')
  const [submissionDrafts, setSubmissionDrafts] = useState<AssignmentSubmission[]>([])

  const course = data.courses.find((item) => item.id === selectedCourseId) ?? data.courses[0]
  const average = course ? getCourseAverage(course) : 0
  const passRate = course
    ? (course.grades.filter((grade) => grade.total >= 60).length / course.grades.length) * 100
    : 0
  const excellentRate = course
    ? (course.grades.filter((grade) => grade.total >= 85).length / course.grades.length) * 100
    : 0
  const attendanceAvg = course
    ? (course.attendance.reduce((sum, record) => sum + record.present, 0) /
        course.attendance.reduce(
          (sum, record) => sum + record.present + record.late + record.absent + record.leave,
          0,
        )) *
      100
    : 0
  const teachers = course ? data.teachers.filter((teacher) => course.teacherIds.includes(teacher.id)) : []

  const gradeRows = useMemo(() => {
    if (!course) return []
    return course.grades
      .map((grade) => ({
        grade,
        student: data.students.find((student) => student.id === grade.studentId),
      }))
      .filter((row) => row.student)
      .filter((row) => {
        if (!query.trim()) return true
        const keyword = query.trim().toLowerCase()
        return (
          row.student!.name.toLowerCase().includes(keyword) ||
          row.student!.studentNo.toLowerCase().includes(keyword)
        )
      })
      .sort((a, b) => b.grade.total - a.grade.total)
  }, [course, data.students, query])

  const attendanceRows = useMemo(() => {
    if (!course) return []
    return course.attendance
      .map((record) => ({
        record,
        student: data.students.find((student) => student.id === record.studentId),
      }))
      .filter((row) => row.student)
      .filter((row) => {
        if (!query.trim()) return true
        const keyword = query.trim().toLowerCase()
        return (
          row.student!.name.toLowerCase().includes(keyword) ||
          row.student!.studentNo.toLowerCase().includes(keyword)
        )
      })
      .sort((a, b) => b.record.absent - a.record.absent || b.record.late - a.record.late)
  }, [course, data.students, query])

  const pagedGrades = gradeRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const pagedAttendance = attendanceRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const editingStudent = data.students.find((student) => student.id === editStudentId)
  const editingGrade = course?.grades.find((grade) => grade.studentId === editStudentId)
  const activeAssignment = course?.assignments.find((assignment) => assignment.id === activeAssignmentId)
  const visibleSubmissions = submissionDrafts.filter((submission) => {
    const student = data.students.find((item) => item.id === submission.studentId)
    const keyword = assignmentQuery.trim().toLowerCase()
    return !keyword || student?.name.toLowerCase().includes(keyword) || student?.studentNo.includes(keyword)
  })
  const gradedDraftCount = submissionDrafts.filter((submission) => submission.score !== null).length

  const openGradeEditor = (studentId: string) => {
    if (!course) return
    const grade = course.grades.find((record) => record.studentId === studentId)
    if (!grade) return
    setForm({ usual: grade.usual, midterm: grade.midterm, final: grade.final })
    setEditStudentId(studentId)
  }

  const changeCourse = (courseId: string) => {
    setSelectedCourseId(courseId)
    setPage(1)
    setQuery('')
  }

  const changeTab = (nextTab: CourseTab) => {
    setTab(nextTab)
    setPage(1)
    setQuery('')
  }

  const handleSaveGrade = (event: FormEvent) => {
    event.preventDefault()
    if (!course || !editStudentId) return
    if ([form.usual, form.midterm, form.final].some((value) => value < 0 || value > 100)) {
      onToast('成绩必须在 0 到 100 之间')
      return
    }
    updateGrade(course.id, editStudentId, form)
    setEditStudentId(null)
    onToast(`${editingStudent?.name ?? '学生'}的成绩已更新`)
  }

  const createSubmissionDrafts = (assignment: Assignment): AssignmentSubmission[] => {
    if (assignment.submissions?.length) return assignment.submissions.map((item) => ({ ...item }))
    return course.studentIds.slice(0, assignment.submitted).map((studentId, index) => {
      const courseGrade = course.grades.find((grade) => grade.studentId === studentId)
      const isGraded = index < assignment.graded
      const score = isGraded ? Math.max(60, Math.min(100, (courseGrade?.total ?? 78) + ((index % 5) - 2))) : null
      return {
        studentId,
        score,
        feedback: isGraded ? (score! >= 85 ? '完成质量较好，思路清晰。' : '基本完成要求，请注意关键步骤。') : '',
        gradedAt: isGraded ? '历史批改记录' : undefined,
      }
    })
  }

  const openAssignmentWorkspace = (assignment: Assignment) => {
    setActiveAssignmentId(assignment.id)
    setAssignmentQuery('')
    setSubmissionDrafts(createSubmissionDrafts(assignment))
  }

  const updateSubmission = (studentId: string, patch: Partial<AssignmentSubmission>) => {
    setSubmissionDrafts((current) =>
      current.map((submission) =>
        submission.studentId === studentId ? { ...submission, ...patch } : submission,
      ),
    )
  }

  const saveAssignmentGrading = () => {
    if (!activeAssignment) return
    const invalid = submissionDrafts.some(
      (submission) => submission.score !== null && (submission.score < 0 || submission.score > 100),
    )
    if (invalid) {
      onToast('作业分数必须在 0 到 100 之间')
      return
    }
    const nextSubmissions = submissionDrafts.map((submission) => ({
      ...submission,
      gradedAt: submission.score !== null ? '刚刚更新' : undefined,
    }))
    updateAssignmentSubmissions(course.id, activeAssignment.id, nextSubmissions)
    setActiveAssignmentId(null)
    onToast(`${activeAssignment.title} 批改进度已保存`)
  }

  const exportGrades = () => {
    if (!course) return
    const header = ['学号', '姓名', '班级', '平时成绩', '期中成绩', '期末成绩', '总评', '等级', '绩点']
    const rows = gradeRows.map(({ grade, student }) => [
      student!.studentNo,
      student!.name,
      student!.className,
      grade.usual,
      grade.midterm,
      grade.final,
      grade.total,
      grade.letter,
      grade.gradePoint.toFixed(1),
    ])
    const csv = [header, ...rows].map((row) => row.join(',')).join('\n')
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${course.name}-成绩表.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    onToast(`已导出 ${course.name} 成绩表`)
  }

  if (!course) return <EmptyState title="暂无课程" description="请先恢复样例数据。" />

  return (
    <div className="page courses-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow"><BookOpenCheck size={14} />教学管理</p>
          <h1>课程与课堂</h1>
          <p className="page-subtitle">统一管理成绩、作业批改、考勤与任课教师协作。</p>
        </div>
        <button type="button" className="button button-primary" onClick={exportGrades}>
          <ArrowDownToLine size={16} />
          导出当前成绩
        </button>
      </section>

      <section className="course-selector">
        {data.courses.map((item) => (
          <button
            type="button"
            key={item.id}
            className={`course-select-card ${item.id === course.id ? 'active' : ''}`}
            onClick={() => changeCourse(item.id)}
          >
            <span className="course-select-top">
              <span className="course-code-chip" style={{ color: item.color, background: `${item.color}15` }}>
                {item.code}
              </span>
              {item.id === course.id ? <CheckCircle2 size={16} style={{ color: item.color }} /> : null}
            </span>
            <strong>{item.name}</strong>
            <span className="course-select-meta">
              <small>{item.studentIds.length} 名学生</small>
              <small>{item.teacherIds.length} 名教师</small>
            </span>
            <span className="mini-progress-row">
              <ProgressBar value={getCourseProgress(item)} color={item.color} />
              <b>{getCourseProgress(item)}%</b>
            </span>
          </button>
        ))}
      </section>

      <section className="panel course-hero">
        <div className="course-hero-main">
          <span className="course-big-code" style={{ background: `${course.color}18`, color: course.color }}>
            {course.code}
          </span>
          <div>
            <div className="course-title-line">
              <h2>{course.name}</h2>
              <StatusBadge tone="success">进行中</StatusBadge>
            </div>
            <p>{course.semester} · <MapPin size={13} /> {course.location} · <Clock3 size={13} /> {course.schedule}</p>
            <div className="teacher-chip-list">
              {teachers.map((teacher) => (
                <span className="teacher-chip" key={teacher.id}>
                  <Avatar name={teacher.name} size="sm" />
                  {teacher.name}
                  <small>{teacher.title}</small>
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="course-kpis">
          <span><small>平均成绩</small><strong>{average.toFixed(1)}</strong></span>
          <span><small>及格率</small><strong>{passRate.toFixed(1)}%</strong></span>
          <span><small>优秀率</small><strong>{excellentRate.toFixed(1)}%</strong></span>
          <span><small>出勤率</small><strong>{attendanceAvg.toFixed(1)}%</strong></span>
        </div>
      </section>

      <section className="panel course-workspace">
        <header className="workspace-toolbar">
          <div className="segmented-control" role="tablist" aria-label="课程管理模块">
            <button
              type="button"
              className={tab === 'grades' ? 'active' : ''}
              onClick={() => changeTab('grades')}
            >
              成绩管理
              <span>{course.grades.length}</span>
            </button>
            <button
              type="button"
              className={tab === 'assignments' ? 'active' : ''}
              onClick={() => changeTab('assignments')}
            >
              作业批改
              <span>{course.assignments.filter((item) => item.status !== '已完成').length}</span>
            </button>
            <button
              type="button"
              className={tab === 'attendance' ? 'active' : ''}
              onClick={() => changeTab('attendance')}
            >
              考勤记录
              <span>{course.attendance.filter((item) => item.absent > 0).length}</span>
            </button>
          </div>
          {tab !== 'assignments' ? (
            <label className="table-search">
              <Search size={15} />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setPage(1)
                }}
                placeholder="搜索姓名或学号"
              />
            </label>
          ) : (
            <span className="policy-note"><ClipboardCheck size={14} /> 按截止日期排序</span>
          )}
        </header>

        {tab === 'grades' ? (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>学生</th>
                    <th>学号</th>
                    <th>平时 30%</th>
                    <th>期中 30%</th>
                    <th>期末 40%</th>
                    <th>总评</th>
                    <th>等级</th>
                    <th>更新时间</th>
                    <th className="align-right">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedGrades.map(({ student, grade }) => (
                    <tr key={student!.id}>
                      <td>
                        <span className="person-cell">
                          <Avatar name={student!.name} size="sm" />
                          <span><strong>{student!.name}</strong><small>{student!.className}</small></span>
                        </span>
                      </td>
                      <td className="mono-cell">{student!.studentNo}</td>
                      <td>{grade.usual}</td>
                      <td>{grade.midterm}</td>
                      <td>{grade.final}</td>
                      <td><strong className="score-emphasis">{grade.total}</strong></td>
                      <td><StatusBadge tone={letterTone(grade.letter)}>{grade.letter}</StatusBadge></td>
                      <td className="muted-cell">{grade.updatedAt}</td>
                      <td className="align-right">
                        <button type="button" className="table-action" onClick={() => openGradeEditor(student!.id)}>
                          录入
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageSize={PAGE_SIZE} total={gradeRows.length} onChange={setPage} />
          </>
        ) : null}

        {tab === 'assignments' ? (
          <div className="assignment-grid">
            {course.assignments.map((assignment, index) => {
              const progress = Math.round((assignment.graded / assignment.total) * 100)
              return (
                <article className="assignment-card" key={assignment.id}>
                  <header>
                    <span className="assignment-index">{String(index + 1).padStart(2, '0')}</span>
                    <StatusBadge
                      tone={
                        assignment.status === '已完成'
                          ? 'success'
                          : assignment.status === '待批改'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {assignment.status}
                    </StatusBadge>
                  </header>
                  <h3>{assignment.title}</h3>
                  <p><Clock3 size={14} /> 截止 {assignment.dueDate}</p>
                  <div className="assignment-numbers">
                    <span><strong>{assignment.submitted}</strong><small>已提交</small></span>
                    <span><strong>{assignment.graded}</strong><small>已批改</small></span>
                    <span><strong>{assignment.total - assignment.submitted}</strong><small>未提交</small></span>
                  </div>
                  <div className="assignment-progress">
                    <span><small>批改进度</small><b>{progress}%</b></span>
                    <ProgressBar value={progress} color={course.color} />
                  </div>
                  <button
                    type="button"
                    className="button button-secondary button-full"
                    onClick={() => openAssignmentWorkspace(assignment)}
                  >
                    {assignment.status === '已完成' ? '查看批改结果' : '继续批改'}
                    <ChevronRight size={15} />
                  </button>
                </article>
              )
            })}
          </div>
        ) : null}

        {tab === 'attendance' ? (
          <>
            <div className="attendance-summary-strip">
              <span><Users size={17} /><b>84</b> 名选课学生</span>
              <span><CheckCircle2 size={17} /><b>{attendanceAvg.toFixed(1)}%</b> 平均出勤</span>
              <span><Clock3 size={17} /><b>{course.attendance.reduce((sum, item) => sum + item.late, 0)}</b> 次迟到</span>
              <span className="danger-copy"><b>{course.attendance.reduce((sum, item) => sum + item.absent, 0)}</b> 次缺勤</span>
            </div>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>学生</th>
                    <th>学号</th>
                    <th>出勤</th>
                    <th>迟到</th>
                    <th>缺勤</th>
                    <th>请假</th>
                    <th>出勤率</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedAttendance.map(({ student, record }) => {
                    const rate =
                      (record.present / (record.present + record.late + record.absent + record.leave)) * 100
                    return (
                      <tr key={student!.id}>
                        <td>
                          <span className="person-cell">
                            <Avatar name={student!.name} size="sm" />
                            <span><strong>{student!.name}</strong><small>{student!.className}</small></span>
                          </span>
                        </td>
                        <td className="mono-cell">{student!.studentNo}</td>
                        <td>{record.present}</td>
                        <td>{record.late}</td>
                        <td className={record.absent >= 2 ? 'danger-copy' : ''}>{record.absent}</td>
                        <td>{record.leave}</td>
                        <td>
                          <span className="inline-progress">
                            <ProgressBar value={rate} color={rate < 85 ? '#b95748' : '#287b61'} />
                            <b>{rate.toFixed(1)}%</b>
                          </span>
                        </td>
                        <td>
                          <StatusBadge tone={rate < 85 ? 'danger' : record.late > 0 ? 'warning' : 'success'}>
                            {rate < 85 ? '需关注' : record.late > 0 ? '有迟到' : '正常'}
                          </StatusBadge>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageSize={PAGE_SIZE} total={attendanceRows.length} onChange={setPage} />
          </>
        ) : null}
      </section>

      <Modal
        open={Boolean(activeAssignment)}
        title={activeAssignment?.status === '已完成' ? '查看批改结果' : '作业批改工作区'}
        description={activeAssignment ? `${course.name} · ${activeAssignment.title} · 截止 ${activeAssignment.dueDate}` : ''}
        onClose={() => setActiveAssignmentId(null)}
        size="lg"
        footer={
          <>
            <span className="grading-footer-summary">
              已批改 <strong>{gradedDraftCount}</strong> / {submissionDrafts.length} 份
            </span>
            <button type="button" className="button button-ghost" onClick={() => setActiveAssignmentId(null)}>关闭</button>
            <button type="button" className="button button-primary" onClick={saveAssignmentGrading}>
              <Save size={15} />保存批改
            </button>
          </>
        }
      >
        {activeAssignment ? (
          <div className="grading-workspace">
            <div className="grading-summary">
              <span><FileCheck2 size={18} /><small>提交情况</small><strong>{activeAssignment.submitted} / {activeAssignment.total}</strong></span>
              <span><ClipboardCheck size={18} /><small>已批改</small><strong>{gradedDraftCount}</strong></span>
              <span><Clock3 size={18} /><small>待批改</small><strong>{Math.max(0, submissionDrafts.length - gradedDraftCount)}</strong></span>
              <label className="table-search grading-search">
                <Search size={15} />
                <input value={assignmentQuery} onChange={(event) => setAssignmentQuery(event.target.value)} placeholder="搜索姓名或学号" />
              </label>
            </div>
            <div className="grading-help">在分数栏填写 0–100 分即视为完成批改；清空分数可恢复为待批改。评语将随本次批改记录保存。</div>
            <div className="table-scroll grading-table-wrap">
              <table className="data-table grading-table">
                <thead>
                  <tr><th>学生</th><th>学号</th><th>提交状态</th><th>分数</th><th>教师评语</th><th>批改状态</th></tr>
                </thead>
                <tbody>
                  {visibleSubmissions.map((submission) => {
                    const student = data.students.find((item) => item.id === submission.studentId)
                    if (!student) return null
                    return (
                      <tr key={submission.studentId}>
                        <td><span className="person-cell"><Avatar name={student.name} size="sm" /><span><strong>{student.name}</strong><small>{student.className}</small></span></span></td>
                        <td className="mono-cell">{student.studentNo}</td>
                        <td><StatusBadge tone="success">已提交</StatusBadge></td>
                        <td>
                          <input
                            className="grading-score-input"
                            type="number"
                            min="0"
                            max="100"
                            value={submission.score ?? ''}
                            placeholder="待批"
                            aria-label={`${student.name}作业分数`}
                            onChange={(event) => updateSubmission(submission.studentId, { score: event.target.value === '' ? null : Number(event.target.value) })}
                          />
                        </td>
                        <td>
                          <input
                            className="grading-feedback-input"
                            value={submission.feedback}
                            placeholder="填写评语或改进建议"
                            aria-label={`${student.name}作业评语`}
                            onChange={(event) => updateSubmission(submission.studentId, { feedback: event.target.value })}
                          />
                        </td>
                        <td><StatusBadge tone={submission.score === null ? 'warning' : 'success'}>{submission.score === null ? '待批改' : '已批改'}</StatusBadge></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {visibleSubmissions.length === 0 ? <EmptyState title="没有匹配的学生" description="请更换姓名或学号后重试。" /> : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(editStudentId)}
        title="录入课程成绩"
        description={`${editingStudent?.name ?? ''} · ${editingStudent?.studentNo ?? ''} · ${course.name}`}
        onClose={() => setEditStudentId(null)}
        footer={
          <>
            <button type="button" className="button button-ghost" onClick={() => setEditStudentId(null)}>取消</button>
            <button type="submit" form="grade-form" className="button button-primary">保存成绩</button>
          </>
        }
      >
        <form id="grade-form" className="grade-form" onSubmit={handleSaveGrade}>
          <div className="score-preview">
            <span>当前总评</span>
            <strong>{editingGrade?.total ?? 0}</strong>
            <StatusBadge tone={letterTone(editingGrade?.letter ?? 'F')}>{editingGrade?.letter ?? 'F'}</StatusBadge>
          </div>
          <div className="form-grid form-grid-3">
            <label className="form-field">
              <span>平时成绩 <small>30%</small></span>
              <input
                type="number"
                min="0"
                max="100"
                value={form.usual}
                onChange={(event) => setForm({ ...form, usual: Number(event.target.value) })}
              />
            </label>
            <label className="form-field">
              <span>期中成绩 <small>30%</small></span>
              <input
                type="number"
                min="0"
                max="100"
                value={form.midterm}
                onChange={(event) => setForm({ ...form, midterm: Number(event.target.value) })}
              />
            </label>
            <label className="form-field">
              <span>期末成绩 <small>40%</small></span>
              <input
                type="number"
                min="0"
                max="100"
                value={form.final}
                onChange={(event) => setForm({ ...form, final: Number(event.target.value) })}
              />
            </label>
          </div>
          <div className="formula-note">
            总评 = 平时 × 30% + 期中 × 30% + 期末 × 40%，保存后同步更新学生绩点。
            <strong>预计总评：{Math.round(form.usual * 0.3 + form.midterm * 0.3 + form.final * 0.4)}</strong>
          </div>
        </form>
      </Modal>
    </div>
  )
}
