import { useEffect, useMemo, useState } from 'react'
import { createDefaultGrade, createEmptyStudent, createSeedData } from '../data/seed'
import type {
  Achievement,
  AppData,
  AssignmentSubmission,
  GradeRecord,
  Student,
  TeachingNotification,
  Violation,
} from '../types'

const STORAGE_KEY = 'zhixu-smart-teaching-v3'

function scoreToGrade(total: number): { letter: string; point: number } {
  if (total >= 90) return { letter: 'A', point: 4.0 }
  if (total >= 85) return { letter: 'A-', point: 3.7 }
  if (total >= 82) return { letter: 'B+', point: 3.3 }
  if (total >= 78) return { letter: 'B', point: 3.0 }
  if (total >= 75) return { letter: 'B-', point: 2.7 }
  if (total >= 72) return { letter: 'C+', point: 2.3 }
  if (total >= 68) return { letter: 'C', point: 2.0 }
  if (total >= 64) return { letter: 'C-', point: 1.5 }
  if (total >= 60) return { letter: 'D', point: 1.0 }
  return { letter: 'F', point: 0 }
}

function loadData(): AppData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return JSON.parse(saved) as AppData
  } catch {
    localStorage.removeItem(STORAGE_KEY)
  }
  return createSeedData()
}

function recalculateStudents(students: Student[], data: AppData): Student[] {
  return students.map((student) => {
    const grades = data.courses
      .map((course) => course.grades.find((grade) => grade.studentId === student.id))
      .filter((grade): grade is GradeRecord => Boolean(grade))
    const validGrades = grades.filter((grade) => grade.updatedAt !== '尚未录入')
    const gpa =
      validGrades.length > 0
        ? validGrades.reduce((sum, grade) => sum + grade.gradePoint, 0) / validGrades.length
        : 0
    return {
      ...student,
      gpa: Number(gpa.toFixed(2)),
      credits: grades.reduce((sum, grade) => sum + (grade.total >= 60 ? 15 : 0), 0),
      status:
        gpa < 2.3 || student.violations.some((violation) => violation.severity === 3)
          ? '重点关注'
          : '在读',
    }
  })
}

export function useAppData() {
  const [data, setData] = useState<AppData>(loadData)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [data])

  const actions = useMemo(
    () => ({
      updateGrade(
        courseId: string,
        studentId: string,
        scores: Pick<GradeRecord, 'usual' | 'midterm' | 'final'>,
      ) {
        setData((current) => {
          const total = Math.round(scores.usual * 0.3 + scores.midterm * 0.3 + scores.final * 0.4)
          const { letter, point } = scoreToGrade(total)
          const nextCourses = current.courses.map((course) => {
            if (course.id !== courseId) return course
            return {
              ...course,
              grades: course.grades.map((grade) =>
                grade.studentId === studentId
                  ? {
                      ...grade,
                      ...scores,
                      total,
                      letter,
                      gradePoint: point,
                      updatedAt: '刚刚更新',
                    }
                  : grade,
              ),
            }
          })
          const next = { ...current, courses: nextCourses }
          return { ...next, students: recalculateStudents(current.students, next) }
        })
      },

      updateAssignmentSubmissions(
        courseId: string,
        assignmentId: string,
        submissions: AssignmentSubmission[],
      ) {
        setData((current) => ({
          ...current,
          courses: current.courses.map((course) => {
            if (course.id !== courseId) return course
            return {
              ...course,
              assignments: course.assignments.map((assignment) => {
                if (assignment.id !== assignmentId) return assignment
                const graded = submissions.filter((submission) => submission.score !== null).length
                return {
                  ...assignment,
                  submissions,
                  graded,
                  status:
                    graded >= assignment.submitted
                      ? '已完成'
                      : graded === 0
                        ? '待批改'
                        : '批改中',
                }
              }),
            }
          }),
        }))
      },

      addStudent(input: Pick<Student, 'name' | 'studentNo' | 'className' | 'major' | 'email' | 'phone'>) {
        const student = createEmptyStudent(input)
        setData((current) => {
          const nextCourses = current.courses.map((course) => ({
            ...course,
            studentIds: [...course.studentIds, student.id],
            grades: [...course.grades, createDefaultGrade(student.id)],
            attendance: [
              ...course.attendance,
              { studentId: student.id, present: 16, late: 0, absent: 0, leave: 0 },
            ],
          }))
          return {
            ...current,
            students: [student, ...current.students],
            courses: nextCourses,
          }
        })
        return student
      },

      addAchievement(studentId: string, category: 'awards' | 'competitions' | 'exchanges', item: Achievement) {
        setData((current) => ({
          ...current,
          students: current.students.map((student) =>
            student.id === studentId
              ? { ...student, [category]: [item, ...student[category]] }
              : student,
          ),
        }))
      },

      addViolation(studentId: string, item: Violation) {
        setData((current) => ({
          ...current,
          students: current.students.map((student) =>
            student.id === studentId
              ? {
                  ...student,
                  violations: [item, ...student.violations],
                  status: item.severity === 3 ? '重点关注' : student.status,
                }
              : student,
          ),
        }))
      },

      addNotification(notification: TeachingNotification) {
        setData((current) => ({
          ...current,
          notifications: [notification, ...current.notifications],
        }))
      },

      resetData() {
        setData(createSeedData())
      },
    }),
    [],
  )

  return { data, ...actions }
}
