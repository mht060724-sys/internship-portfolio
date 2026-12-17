import { useMemo, useState } from 'react'
import {
  BookOpenCheck,
  CalendarClock,
  ChevronRight,
  GraduationCap,
  Mail,
  Phone,
  Search,
  Star,
  Users,
} from 'lucide-react'
import { getCourseAverage, getTeacherCourses } from '../lib/analytics'
import type { AppData, Teacher } from '../types'
import { Avatar, Modal, ProgressBar, StatusBadge } from '../components/ui'

interface TeachersProps {
  data: AppData
}

type TitleFilter = '全部' | '教授' | '副教授' | '讲师'

export function Teachers({ data }: TeachersProps) {
  const [query, setQuery] = useState('')
  const [titleFilter, setTitleFilter] = useState<TitleFilter>('全部')
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null)
  const selectedTeacher = data.teachers.find((teacher) => teacher.id === selectedTeacherId)
  const selectedCourses = selectedTeacher ? getTeacherCourses(data, selectedTeacher.id) : []
  const averageEvaluation =
    data.teachers.reduce((sum, teacher) => sum + teacher.evaluation, 0) / Math.max(1, data.teachers.length)
  const averageHours =
    data.teachers.reduce((sum, teacher) => sum + teacher.weeklyHours, 0) / Math.max(1, data.teachers.length)
  const ranking = [...data.teachers].sort((a, b) => b.evaluation - a.evaluation)

  const filteredTeachers = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return data.teachers
      .filter((teacher) => titleFilter === '全部' || teacher.title === titleFilter)
      .filter(
        (teacher) =>
          !keyword ||
          teacher.name.toLowerCase().includes(keyword) ||
          teacher.teacherNo.toLowerCase().includes(keyword) ||
          teacher.department.toLowerCase().includes(keyword) ||
          teacher.direction.toLowerCase().includes(keyword),
      )
  }, [data.teachers, query, titleFilter])

  return (
    <div className="page teachers-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow"><GraduationCap size={14} />师资管理</p>
          <h1>教师与授课效果</h1>
          <p className="page-subtitle">查看任课安排、教学负荷与学生评教，支持协同授课管理。</p>
        </div>
        <StatusBadge tone="success">每门课程 3 名教师协同授课</StatusBadge>
      </section>

      <section className="teacher-summary">
        <article>
          <span className="mini-stat-icon mint"><GraduationCap size={19} /></span>
          <div><small>任课教师</small><strong>{data.teachers.length}<em>名</em></strong></div>
          <p>覆盖 4 门课程</p>
        </article>
        <article>
          <span className="mini-stat-icon blue"><Star size={19} /></span>
          <div><small>平均评教</small><strong>{averageEvaluation.toFixed(1)}<em>分</em></strong></div>
          <p>较上学期 +1.6</p>
        </article>
        <article>
          <span className="mini-stat-icon amber"><CalendarClock size={19} /></span>
          <div><small>平均周课时</small><strong>{averageHours.toFixed(1)}<em>时</em></strong></div>
          <p>教学负荷合理</p>
        </article>
        <article>
          <span className="mini-stat-icon coral"><Users size={19} /></span>
          <div><small>生师比</small><strong>7<em>: 1</em></strong></div>
          <p>84 名学生 / 12 名教师</p>
        </article>
      </section>

      <section className="teacher-content-grid">
        <div className="teacher-directory">
          <div className="directory-toolbar">
            <div className="filter-tabs compact">
              {(['全部', '教授', '副教授', '讲师'] as TitleFilter[]).map((title) => (
                <button
                  type="button"
                  key={title}
                  className={titleFilter === title ? 'active' : ''}
                  onClick={() => setTitleFilter(title)}
                >
                  {title}
                </button>
              ))}
            </div>
            <label className="table-search">
              <Search size={15} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索教师或研究方向" />
            </label>
          </div>

          <div className="teacher-card-grid">
            {filteredTeachers.map((teacher) => {
              const courses = getTeacherCourses(data, teacher.id)
              return (
                <article className="teacher-card" key={teacher.id}>
                  <header>
                    <Avatar name={teacher.name} size="lg" />
                    <div>
                      <span><h3>{teacher.name}</h3><StatusBadge tone="neutral">{teacher.title}</StatusBadge></span>
                      <p>{teacher.teacherNo} · {teacher.department}</p>
                    </div>
                    <button type="button" className="icon-button" onClick={() => setSelectedTeacherId(teacher.id)} aria-label={`查看${teacher.name}详情`}>
                      <ChevronRight size={17} />
                    </button>
                  </header>
                  <p className="teacher-direction">{teacher.direction}</p>
                  <div className="teacher-course-tags">
                    {courses.map((course) => (
                      <span key={course.id} style={{ color: course.color, background: `${course.color}12` }}>
                        {course.shortName}
                      </span>
                    ))}
                  </div>
                  <div className="evaluation-row">
                    <span><small>授课效果</small><strong>{teacher.evaluation.toFixed(1)}</strong></span>
                    <ProgressBar value={teacher.evaluation} color={teacher.evaluation >= 94 ? '#287b61' : '#bb7839'} />
                  </div>
                  <div className="teacher-card-foot">
                    <span><CalendarClock size={14} /> 每周 {teacher.weeklyHours} 课时</span>
                    <button type="button" className="text-button" onClick={() => setSelectedTeacherId(teacher.id)}>
                      查看详情 <ChevronRight size={14} />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </div>

        <aside className="panel evaluation-ranking">
          <header className="panel-header">
            <div><h2>评教排行</h2><p>学生匿名评价综合分</p></div>
            <span className="rating-icon"><Star size={17} /></span>
          </header>
          <div className="ranking-list">
            {ranking.slice(0, 6).map((teacher, index) => (
              <button type="button" key={teacher.id} onClick={() => setSelectedTeacherId(teacher.id)}>
                <span className={`ranking-index rank-${index + 1}`}>{index + 1}</span>
                <Avatar name={teacher.name} size="sm" />
                <span><strong>{teacher.name}</strong><small>{teacher.title} · {teacher.department}</small></span>
                <b>{teacher.evaluation.toFixed(1)}</b>
              </button>
            ))}
          </div>
          <div className="evaluation-note">
            <BookOpenCheck size={16} />
            <p>评教覆盖教学清晰度、课堂互动与备课充分度，共收集 <b>{data.students.length * 4}</b> 份有效评价。</p>
          </div>
        </aside>
      </section>

      <Modal
        open={Boolean(selectedTeacher)}
        title="教师授课档案"
        description={
          selectedTeacher
            ? `${selectedTeacher.teacherNo} · ${selectedTeacher.title} · ${selectedTeacher.department}`
            : ''
        }
        size="lg"
        onClose={() => setSelectedTeacherId(null)}
      >
        {selectedTeacher ? (
          <TeacherProfile data={data} teacher={selectedTeacher} courses={selectedCourses} />
        ) : null}
      </Modal>
    </div>
  )
}

function TeacherProfile({
  data,
  teacher,
  courses,
}: {
  data: AppData
  teacher: Teacher
  courses: ReturnType<typeof getTeacherCourses>
}) {
  return (
    <div className="teacher-profile">
      <div className="profile-hero teacher-profile-hero">
        <Avatar name={teacher.name} size="xl" />
        <div className="profile-identity">
          <span><h3>{teacher.name}</h3><StatusBadge tone="info">{teacher.title}</StatusBadge></span>
          <p>{teacher.department} · {teacher.direction}</p>
          <small><Mail size={13} /> {teacher.email}</small>
          <small><Phone size={13} /> {teacher.phone}</small>
        </div>
        <div className="profile-gpa">
          <small>授课效果</small>
          <strong>{teacher.evaluation.toFixed(1)}</strong>
          <span>/ 100</span>
        </div>
      </div>

      <section className="profile-section">
        <header><h4><Star size={17} />教学评价维度</h4><span>匿名评教</span></header>
        <div className="evaluation-bars">
          <span><small>讲解清晰度</small><ProgressBar value={teacher.clarity} /><b>{teacher.clarity}</b></span>
          <span><small>课堂互动性</small><ProgressBar value={teacher.engagement} /><b>{teacher.engagement}</b></span>
          <span><small>备课充分度</small><ProgressBar value={teacher.preparation} /><b>{teacher.preparation}</b></span>
        </div>
      </section>

      <section className="profile-section">
        <header><h4><BookOpenCheck size={17} />本学期授课</h4><span>每周 {teacher.weeklyHours} 课时</span></header>
        <div className="teacher-course-detail-list">
          {courses.map((course) => (
            <article key={course.id}>
              <span className="course-code-block" style={{ color: course.color, background: `${course.color}15` }}>{course.code}</span>
              <div><strong>{course.name}</strong><p>{course.schedule} · {course.location}</p></div>
              <span><small>学生</small><b>{course.studentIds.length}</b></span>
              <span><small>课程均分</small><b>{getCourseAverage(course).toFixed(1)}</b></span>
            </article>
          ))}
        </div>
      </section>

      <div className="teacher-service-grid">
        <article><strong>作业批改</strong><p>本学期累计处理 286 份课程作业</p><StatusBadge tone="success">按时率 96%</StatusBadge></article>
        <article><strong>答疑辅导</strong><p>每周固定 2 次课后答疑，共服务 {Math.round(data.students.length * 0.72)} 人次</p><StatusBadge tone="info">学生满意度高</StatusBadge></article>
      </div>
    </div>
  )
}
