export type PageKey =
  | 'dashboard'
  | 'courses'
  | 'students'
  | 'teachers'
  | 'rankings'
  | 'notifications'
  | 'algorithms'

export type NotificationChannel = '站内信' | '邮件' | '短信'

export interface Achievement {
  id: string
  title: string
  level: string
  date: string
  description: string
}

export interface Violation {
  id: string
  title: string
  severity: 1 | 2 | 3
  date: string
  description: string
}

export interface Student {
  id: string
  studentNo: string
  name: string
  gender: '男' | '女'
  major: string
  className: string
  email: string
  phone: string
  gpa: number
  credits: number
  status: '在读' | '重点关注'
  awards: Achievement[]
  competitions: Achievement[]
  exchanges: Achievement[]
  violations: Violation[]
}

export interface Teacher {
  id: string
  teacherNo: string
  name: string
  title: string
  department: string
  email: string
  phone: string
  evaluation: number
  clarity: number
  engagement: number
  preparation: number
  weeklyHours: number
  direction: string
}

export interface GradeRecord {
  studentId: string
  usual: number
  midterm: number
  final: number
  total: number
  letter: string
  gradePoint: number
  updatedAt: string
}

export interface Assignment {
  id: string
  title: string
  dueDate: string
  submitted: number
  graded: number
  total: number
  status: '批改中' | '待批改' | '已完成'
  submissions?: AssignmentSubmission[]
}

export interface AssignmentSubmission {
  studentId: string
  score: number | null
  feedback: string
  gradedAt?: string
}

export interface AttendanceRecord {
  studentId: string
  present: number
  late: number
  absent: number
  leave: number
}

export interface Course {
  id: string
  code: string
  name: string
  shortName: string
  semester: string
  credits: number
  schedule: string
  location: string
  color: string
  teacherIds: string[]
  studentIds: string[]
  grades: GradeRecord[]
  assignments: Assignment[]
  attendance: AttendanceRecord[]
}

export interface TeachingNotification {
  id: string
  title: string
  content: string
  channels: NotificationChannel[]
  audience: string
  courseId?: string
  sentAt: string
  readRate: number
  recipients: number
  status: '已发送' | '发送中'
}

export interface AppData {
  students: Student[]
  teachers: Teacher[]
  courses: Course[]
  notifications: TeachingNotification[]
}

export interface SearchItem {
  id: string
  type: 'student' | 'teacher' | 'course'
  title: string
  subtitle: string
  meta: string
  rawId: string
}

export interface RankingRow {
  id: string
  rank: number
  title: string
  subtitle: string
  value: number
  detail: string
  trend: number
}

export type RankingMetric = 'gpa' | 'grade' | 'evaluation' | 'violation'
