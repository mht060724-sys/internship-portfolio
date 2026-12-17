import { formatDuration, heapSort, PriorityQueue, TeachingSearchEngine } from './structures'
import type {
  AppData,
  Course,
  GradeRecord,
  RankingMetric,
  RankingRow,
  SearchItem,
  Student,
} from '../types'

export interface AttentionItem {
  id: string
  title: string
  detail: string
  priority: number
  tone: 'danger' | 'warning' | 'info'
}

export function getCourseAverage(course: Course): number {
  if (course.grades.length === 0) return 0
  return course.grades.reduce((sum, grade) => sum + grade.total, 0) / course.grades.length
}

export function getStudentAverage(data: AppData, studentId: string): number {
  const grades = data.courses
    .map((course) => course.grades.find((grade) => grade.studentId === studentId))
    .filter((grade): grade is GradeRecord => Boolean(grade))
  if (grades.length === 0) return 0
  return grades.reduce((sum, grade) => sum + grade.total, 0) / grades.length
}

export function getAttendanceRate(data: AppData): number {
  const records = data.courses.flatMap((course) => course.attendance)
  const present = records.reduce((sum, record) => sum + record.present, 0)
  const total = records.reduce(
    (sum, record) => sum + record.present + record.late + record.absent + record.leave,
    0,
  )
  return total === 0 ? 0 : (present / total) * 100
}

export function getCourseProgress(course: Course): number {
  return Math.round((course.assignments.filter((item) => item.status === '已完成').length / course.assignments.length) * 100)
}

export function createSearchItems(data: AppData): SearchItem[] {
  return [
    ...data.students.map((student) => ({
      id: `student:${student.id}`,
      type: 'student' as const,
      title: student.name,
      subtitle: `${student.studentNo} · ${student.className}`,
      meta: `绩点 ${student.gpa.toFixed(2)} · ${student.major}`,
      rawId: student.studentNo,
    })),
    ...data.teachers.map((teacher) => ({
      id: `teacher:${teacher.id}`,
      type: 'teacher' as const,
      title: teacher.name,
      subtitle: `${teacher.teacherNo} · ${teacher.title}`,
      meta: `${teacher.department} · 评教 ${teacher.evaluation.toFixed(1)}`,
      rawId: teacher.teacherNo,
    })),
    ...data.courses.map((course) => ({
      id: `course:${course.id}`,
      type: 'course' as const,
      title: course.name,
      subtitle: `${course.code} · ${course.semester}`,
      meta: `${course.studentIds.length} 名学生 · ${course.teacherIds.length} 名教师`,
      rawId: course.code,
    })),
  ]
}

export function buildSearchEngine(data: AppData) {
  return new TeachingSearchEngine(createSearchItems(data))
}

export function searchBenchmark(engine: TeachingSearchEngine, query: string) {
  const result = engine.benchmark(query)
  return {
    ...result,
    exactLabel: formatDuration(result.exactMs),
    fuzzyLabel: formatDuration(result.fuzzyMs),
  }
}

export function getAttentionQueue(data: AppData): AttentionItem[] {
  const queue = new PriorityQueue<AttentionItem>((a, b) => a.priority - b.priority)
  const lowGpa = data.students.filter((student) => student.gpa < 2.3)
  const pendingAssignments = data.courses.flatMap((course) =>
    course.assignments.filter((assignment) => assignment.status !== '已完成'),
  )
  const seriousViolations = data.students.flatMap((student) =>
    student.violations.filter((violation) => violation.severity === 3),
  )
  const attendanceAlerts = data.courses.flatMap((course) =>
    course.attendance.filter((record) => record.absent >= 2),
  )

  if (seriousViolations.length > 0) {
    queue.push({
      id: 'serious-violations',
      title: `${seriousViolations.length} 条严重违纪记录待跟进`,
      detail: '建议在本周内完成辅导员与学业导师联合谈话',
      priority: 1,
      tone: 'danger',
    })
  }
  if (attendanceAlerts.length > 0) {
    queue.push({
      id: 'attendance',
      title: `${attendanceAlerts.length} 条考勤异常`,
      detail: '存在两次及以上缺勤，建议联系学生确认情况',
      priority: 2,
      tone: 'danger',
    })
  }
  if (pendingAssignments.length > 0) {
    queue.push({
      id: 'assignments',
      title: `${pendingAssignments.length} 项作业待批改`,
      detail: '优先处理临近截止时间的课程作业',
      priority: 3,
      tone: 'warning',
    })
  }
  if (lowGpa.length > 0) {
    queue.push({
      id: 'gpa',
      title: `${lowGpa.length} 名学生绩点低于 2.3`,
      detail: '建议安排学业导师进行一对一沟通',
      priority: 4,
      tone: 'warning',
    })
  }
  queue.push({
    id: 'evaluation',
    title: '期中评教结果已汇总',
    detail: '12 位教师评教数据已完成同步',
    priority: 5,
    tone: 'info',
  })

  const result: AttentionItem[] = []
  while (queue.size > 0 && result.length < 5) {
    const item = queue.pop()
    if (item) result.push(item)
  }
  return result
}

export function getRankingRows(metric: RankingMetric, data: AppData): RankingRow[] {
  let rows: Omit<RankingRow, 'rank'>[] = []

  if (metric === 'gpa') {
    rows = data.students.map((student) => ({
      id: student.id,
      title: student.name,
      subtitle: `${student.studentNo} · ${student.className}`,
      value: student.gpa,
      detail: `${student.credits} 学分`,
      trend: student.gpa >= 3.5 ? 1 : 0,
    }))
  } else if (metric === 'grade') {
    rows = data.students.map((student) => {
      const average = getStudentAverage(data, student.id)
      return {
        id: student.id,
        title: student.name,
        subtitle: `${student.studentNo} · 四门课程平均`,
        value: Number(average.toFixed(1)),
        detail: average >= 90 ? '优秀' : average >= 80 ? '良好' : average >= 60 ? '合格' : '待提升',
        trend: average >= 85 ? 1 : 0,
      }
    })
  } else if (metric === 'evaluation') {
    rows = data.teachers.map((teacher) => ({
      id: teacher.id,
      title: teacher.name,
      subtitle: `${teacher.title} · ${teacher.department}`,
      value: teacher.evaluation,
      detail: `清晰度 ${teacher.clarity} · 互动 ${teacher.engagement}`,
      trend: teacher.evaluation >= 94 ? 1 : 0,
    }))
  } else {
    rows = data.students.map((student) => {
      const severity = student.violations.reduce((sum, violation) => sum + violation.severity, 0)
      return {
        id: student.id,
        title: student.name,
        subtitle: `${student.studentNo} · ${student.className}`,
        value: severity,
        detail: student.violations[0]?.title ?? '无不良记录',
        trend: -severity,
      }
    })
  }

  const sorted = heapSort(rows, (a, b) => a.value - b.value)
  return sorted.reverse().map((row, index) => ({ ...row, rank: index + 1 }))
}

export function getRankingMeta(metric: RankingMetric): { title: string; unit: string; description: string } {
  if (metric === 'gpa') {
    return { title: '学习绩点排序', unit: 'GPA', description: '综合四门课程绩点' }
  }
  if (metric === 'grade') {
    return { title: '课程成绩排序', unit: '分', description: '四门课程平均成绩' }
  }
  if (metric === 'evaluation') {
    return { title: '教师授课效果', unit: '分', description: '学生期中评教综合分' }
  }
  return { title: '不良记录严重度', unit: '级', description: '按违纪等级累计值降序' }
}

export function getStudentCourseRecords(data: AppData, studentId: string) {
  return data.courses.flatMap((course) => {
    const grade = course.grades.find((record) => record.studentId === studentId)
    return grade ? [{ course, grade }] : []
  })
}

export function getStudentRiskCount(student: Student): number {
  return student.violations.reduce((sum, violation) => sum + violation.severity, 0)
}

export function getTeacherCourses(data: AppData, teacherId: string): Course[] {
  return data.courses.filter((course) => course.teacherIds.includes(teacherId))
}

export function getTopStudents(data: AppData, count = 4): Student[] {
  return heapSort(data.students, (a, b) => a.gpa - b.gpa).reverse().slice(0, count)
}
