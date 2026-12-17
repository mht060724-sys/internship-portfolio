import type {
  AppData,
  Assignment,
  AttendanceRecord,
  Course,
  GradeRecord,
  Student,
  Teacher,
  TeachingNotification,
} from '../types'

const STUDENT_COUNT = 84
const CURRENT_SEMESTER = '2026-2027 学年第一学期'

const surnames = [
  '李',
  '王',
  '张',
  '刘',
  '陈',
  '杨',
  '赵',
  '黄',
  '周',
  '吴',
  '徐',
  '孙',
  '胡',
  '朱',
]

const givenNames = [
  '子涵',
  '雨桐',
  '浩然',
  '思远',
  '嘉怡',
  '明轩',
  '若溪',
  '宇辰',
  '欣悦',
  '俊杰',
  '诗涵',
  '一诺',
  '晨阳',
  '可欣',
  '博文',
  '雅琪',
  '皓宇',
  '梦瑶',
  '睿泽',
  '安琪',
  '梓萱',
  '泽宇',
  '佳宁',
  '天佑',
]

function mulberry32(seed: number) {
  return () => {
    let value = (seed += 0x6d2b79f5)
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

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

function createStudents(random: () => number): Student[] {
  return Array.from({ length: STUDENT_COUNT }, (_, index) => {
    const name = `${surnames[index % surnames.length]}${givenNames[Math.floor(index / surnames.length)]}`
    const studentNo = `202301${String(101 + index).padStart(4, '0')}`
    const className = index < 42 ? '计算机 2301' : '计算机 2302'
    const id = `student-${index + 1}`
    const gender: Student['gender'] = index % 3 === 0 ? '女' : '男'
    const awards = []
    const competitions = []
    const exchanges = []
    const violations = []

    if (index % 13 === 0) {
      awards.push({
        id: `award-${index}-1`,
        title: '校级优秀学生奖学金',
        level: '校级二等奖',
        date: '2026-10-18',
        description: '综合测评排名前 15%，学习态度与课堂参与表现突出。',
      })
    }
    if (index % 19 === 0) {
      awards.push({
        id: `award-${index}-2`,
        title: '国家励志奖学金',
        level: '国家级',
        date: '2026-09-26',
        description: '成绩优异，积极参与学院公益与学习互助活动。',
      })
    }
    if (index % 7 === 0) {
      competitions.push({
        id: `competition-${index}-1`,
        title: index % 2 === 0 ? '蓝桥杯程序设计大赛' : '全国大学生数学建模竞赛',
        level: index % 3 === 0 ? '省级一等奖' : '省级三等奖',
        date: '2026-11-08',
        description: '以团队核心成员身份完成算法设计、实验与答辩。',
      })
    }
    if (index % 23 === 0) {
      exchanges.push({
        id: `exchange-${index}-1`,
        title: '长三角高校人工智能学术交流营',
        level: '学术交流',
        date: '2026-11-21',
        description: '参与青年教师课题汇报，并完成一小时学术海报展示。',
      })
    }
    if (index % 17 === 0) {
      violations.push({
        id: `violation-${index}-3`,
        title: '无故缺勤',
        severity: 3 as const,
        date: '2026-11-14',
        description: '连续两次未按要求参加课程实验，已完成辅导员谈话。',
      })
    } else if (index % 11 === 0) {
      violations.push({
        id: `violation-${index}-2`,
        title: '课堂纪律提醒',
        severity: 2 as const,
        date: '2026-11-03',
        description: '课堂多次使用手机，经任课教师提醒后已改正。',
      })
    } else if (index % 9 === 0) {
      violations.push({
        id: `violation-${index}-1`,
        title: '作业延迟提交',
        severity: 1 as const,
        date: '2026-10-27',
        description: '实验报告延迟 8 小时提交，已按课程规则扣除相应平时分。',
      })
    }

    return {
      id,
      studentNo,
      name,
      gender,
      major: index % 6 === 0 ? '软件工程' : '计算机科学与技术',
      className,
      email: `${studentNo}@campus.edu.cn`,
      phone: `138${String(10000000 + Math.floor(random() * 80000000)).slice(0, 8)}`,
      gpa: 0,
      credits: 0,
      status: index % 17 === 0 ? '重点关注' : '在读',
      awards,
      competitions,
      exchanges,
      violations,
    }
  })
}

const teachers: Teacher[] = [
  {
    id: 'teacher-1',
    teacherNo: 'T201001',
    name: '张明远',
    title: '教授',
    department: '计算机学院',
    email: 'zhangmy@university.edu.cn',
    phone: '13910203841',
    evaluation: 96.8,
    clarity: 97,
    engagement: 95,
    preparation: 98,
    weeklyHours: 12,
    direction: '算法设计、图计算',
  },
  {
    id: 'teacher-2',
    teacherNo: 'T201206',
    name: '陈思远',
    title: '副教授',
    department: '计算机学院',
    email: 'chensy@university.edu.cn',
    phone: '13811726532',
    evaluation: 94.6,
    clarity: 95,
    engagement: 93,
    preparation: 96,
    weeklyHours: 10,
    direction: '数据结构、近似算法',
  },
  {
    id: 'teacher-3',
    teacherNo: 'T201511',
    name: '周雨晴',
    title: '讲师',
    department: '计算机学院',
    email: 'zhouyq@university.edu.cn',
    phone: '13600278195',
    evaluation: 92.3,
    clarity: 93,
    engagement: 94,
    preparation: 90,
    weeklyHours: 9,
    direction: '程序设计基础、算法实践',
  },
  {
    id: 'teacher-4',
    teacherNo: 'T200807',
    name: '李静',
    title: '副教授',
    department: '数学学院',
    email: 'lijing@university.edu.cn',
    phone: '13718904326',
    evaluation: 95.1,
    clarity: 97,
    engagement: 91,
    preparation: 97,
    weeklyHours: 11,
    direction: '数值分析、离散数学',
  },
  {
    id: 'teacher-5',
    teacherNo: 'T200403',
    name: '赵海峰',
    title: '教授',
    department: '数学学院',
    email: 'zhaohf@university.edu.cn',
    phone: '13911845276',
    evaluation: 93.7,
    clarity: 94,
    engagement: 92,
    preparation: 95,
    weeklyHours: 13,
    direction: '优化理论、高等数学',
  },
  {
    id: 'teacher-6',
    teacherNo: 'T201802',
    name: '孙雅文',
    title: '讲师',
    department: '数学学院',
    email: 'sunyw@university.edu.cn',
    phone: '13520983417',
    evaluation: 91.2,
    clarity: 92,
    engagement: 91,
    preparation: 90,
    weeklyHours: 9,
    direction: '概率统计、数学建模',
  },
  {
    id: 'teacher-7',
    teacherNo: 'T200912',
    name: '王建国',
    title: '副教授',
    department: '外国语学院',
    email: 'wangjg@university.edu.cn',
    phone: '13611765482',
    evaluation: 94.2,
    clarity: 93,
    engagement: 96,
    preparation: 94,
    weeklyHours: 10,
    direction: '学术英语、跨文化交际',
  },
  {
    id: 'teacher-8',
    teacherNo: 'T201609',
    name: '林晓雯',
    title: '讲师',
    department: '外国语学院',
    email: 'linxw@university.edu.cn',
    phone: '13711829365',
    evaluation: 92.8,
    clarity: 94,
    engagement: 92,
    preparation: 92,
    weeklyHours: 8,
    direction: '大学英语、英语写作',
  },
  {
    id: 'teacher-9',
    teacherNo: 'T201306',
    name: '郑博文',
    title: '副教授',
    department: '外国语学院',
    email: 'zhengbw@university.edu.cn',
    phone: '13920176842',
    evaluation: 90.9,
    clarity: 91,
    engagement: 90,
    preparation: 92,
    weeklyHours: 9,
    direction: '应用语言学、口语教学',
  },
  {
    id: 'teacher-10',
    teacherNo: 'T200605',
    name: '刘睿',
    title: '教授',
    department: '计算机学院',
    email: 'liurui@university.edu.cn',
    phone: '13811286439',
    evaluation: 95.7,
    clarity: 96,
    engagement: 94,
    preparation: 97,
    weeklyHours: 12,
    direction: '计算机网络、网络安全',
  },
  {
    id: 'teacher-11',
    teacherNo: 'T201704',
    name: '何嘉怡',
    title: '讲师',
    department: '计算机学院',
    email: 'hejy@university.edu.cn',
    phone: '13520948571',
    evaluation: 92.1,
    clarity: 93,
    engagement: 92,
    preparation: 91,
    weeklyHours: 8,
    direction: '网络协议、物联网',
  },
  {
    id: 'teacher-12',
    teacherNo: 'T201108',
    name: '马骁',
    title: '副教授',
    department: '计算机学院',
    email: 'maxiao@university.edu.cn',
    phone: '13710934827',
    evaluation: 93.4,
    clarity: 94,
    engagement: 93,
    preparation: 93,
    weeklyHours: 10,
    direction: '分布式系统、网络测量',
  },
]

interface CourseBlueprint {
  id: string
  code: string
  name: string
  shortName: string
  credits: number
  schedule: string
  location: string
  color: string
  teacherIds: string[]
  difficulty: number
}

const courseBlueprints: CourseBlueprint[] = [
  {
    id: 'course-ds',
    code: 'CS201',
    name: '数据结构与算法',
    shortName: '数据结构',
    credits: 4,
    schedule: '周一 08:00 / 周四 10:00',
    location: '博学楼 A302',
    color: '#287b61',
    teacherIds: ['teacher-1', 'teacher-2', 'teacher-3'],
    difficulty: 0.02,
  },
  {
    id: 'course-math',
    code: 'MA102',
    name: '高等数学 A',
    shortName: '高等数学',
    credits: 5,
    schedule: '周二 08:00 / 周五 08:00',
    location: '致远楼 B201',
    color: '#bb7839',
    teacherIds: ['teacher-4', 'teacher-5', 'teacher-6'],
    difficulty: 0.06,
  },
  {
    id: 'course-english',
    code: 'EN203',
    name: '大学英语 III',
    shortName: '大学英语',
    credits: 3,
    schedule: '周二 14:00 / 周四 14:00',
    location: '明德楼 C108',
    color: '#cf6753',
    teacherIds: ['teacher-7', 'teacher-8', 'teacher-9'],
    difficulty: -0.02,
  },
  {
    id: 'course-network',
    code: 'CS305',
    name: '计算机网络',
    shortName: '计算机网络',
    credits: 3,
    schedule: '周三 10:00 / 周五 14:00',
    location: '博学楼 A415',
    color: '#39749a',
    teacherIds: ['teacher-10', 'teacher-11', 'teacher-12'],
    difficulty: 0.03,
  },
]

function createAssignments(courseIndex: number): Assignment[] {
  const titles = [
    ['线性表综合实验', '栈与队列应用', '树结构编程作业', '图算法课程设计'],
    ['极限与连续习题', '导数应用作业', '积分综合训练', '微分方程预习'],
    ['Unit 3 学术写作', '口语展示', '文献阅读报告', '阶段词汇测试'],
    ['协议分析实验', '子网划分作业', '抓包实践报告', '可靠传输分析'],
  ][courseIndex]
  const dueDates = ['2026-11-12', '2026-11-19', '2026-11-26', '2026-12-08']
  const submitted = [84, 82, 79, 61]
  const graded = [84, 76, 53, 0]
  return titles.map((title, index) => ({
    id: `assignment-${courseIndex + 1}-${index + 1}`,
    title,
    dueDate: dueDates[index],
    submitted: submitted[index],
    graded: graded[index],
    total: 84,
    status: graded[index] === 84 ? '已完成' : graded[index] === 0 ? '待批改' : '批改中',
  }))
}

function createAttendance(studentIndex: number, courseIndex: number, random: () => number): AttendanceRecord {
  const absentChance = random()
  const absent = absentChance > 0.92 ? 2 : absentChance > 0.8 ? 1 : 0
  const late = random() > 0.78 ? 1 : 0
  const leave = (studentIndex + courseIndex) % 29 === 0 ? 1 : 0
  return {
    studentId: `student-${studentIndex + 1}`,
    present: 16 - absent - late - leave,
    late,
    absent,
    leave,
  }
}

function createGrade(studentId: string, ability: number, difficulty: number, random: () => number): GradeRecord {
  const total = clamp(
    Math.round(58 + ability * 34 + (random() - 0.5) * 18 - difficulty * 30),
    38,
    99,
  )
  const usual = clamp(Math.round(total + 4 + random() * 6), 40, 100)
  const midterm = clamp(Math.round(total - 3 + random() * 8), 35, 100)
  const final = clamp(Math.round(total + 2 + random() * 5), 35, 100)
  const { letter, point } = scoreToGrade(total)
  return {
    studentId,
    usual,
    midterm,
    final,
    total,
    letter,
    gradePoint: point,
    updatedAt: '2026-11-28 16:40',
  }
}

function createCourses(students: Student[]): Course[] {
  return courseBlueprints.map((blueprint, courseIndex) => {
    const courseRandom = mulberry32(1403 + courseIndex * 97)
    const grades = students.map((student, studentIndex) => {
      const ability = ((studentIndex * 37) % 101) / 100
      return createGrade(student.id, ability, blueprint.difficulty, courseRandom)
    })
    return {
      ...blueprint,
      semester: CURRENT_SEMESTER,
      studentIds: students.map((student) => student.id),
      grades,
      assignments: createAssignments(courseIndex),
      attendance: students.map((_, studentIndex) => createAttendance(studentIndex, courseIndex, courseRandom)),
    }
  })
}

function syncStudentAcademicSummary(students: Student[], courses: Course[]): Student[] {
  return students.map((student) => {
    const records = courses
      .map((course) => course.grades.find((grade) => grade.studentId === student.id))
      .filter((grade): grade is GradeRecord => Boolean(grade))
    const gpa = records.reduce((sum, grade) => sum + grade.gradePoint, 0) / records.length
    return {
      ...student,
      gpa: Number(gpa.toFixed(2)),
      credits: records.reduce((sum, grade) => sum + (grade.total >= 60 ? 15 : 0), 0),
      status: gpa < 2.3 || student.violations.some((violation) => violation.severity === 3)
        ? '重点关注'
        : '在读',
    }
  })
}

const notifications: TeachingNotification[] = [
  {
    id: 'notification-1',
    title: '关于数据结构课程设计答辩安排的通知',
    content: '课程设计答辩定于 12 月 12 日进行，请各小组于 12 月 9 日前提交项目源码、设计报告和演示视频。',
    channels: ['站内信', '邮件'],
    audience: '数据结构与算法 · 全体学生',
    courseId: 'course-ds',
    sentAt: '今天 09:20',
    readRate: 91,
    recipients: 84,
    status: '已发送',
  },
  {
    id: 'notification-2',
    title: '第十四周教学检查工作提醒',
    content: '请各任课教师于本周五前完成作业批改进度更新，并确认下学期教材征订信息。',
    channels: ['站内信', '邮件'],
    audience: '计算机学院 · 全体教师',
    sentAt: '昨天 16:45',
    readRate: 83,
    recipients: 12,
    status: '已发送',
  },
  {
    id: 'notification-3',
    title: '高等数学 A 阶段测验安排',
    content: '阶段测验将于 12 月 5 日 08:00 在致远楼 B201 举行，请携带学生证并提前 15 分钟入场。',
    channels: ['站内信', '短信'],
    audience: '高等数学 A · 全体学生',
    courseId: 'course-math',
    sentAt: '11 月 29 日 18:10',
    readRate: 97,
    recipients: 84,
    status: '已发送',
  },
  {
    id: 'notification-4',
    title: '网络安全学术讲座报名',
    content: '本周四晚 19:00 举办网络测量与安全主题讲座，计第二课堂 0.2 学分，名额 120 人。',
    channels: ['站内信'],
    audience: '计算机学院 · 全体学生',
    sentAt: '11 月 28 日 10:30',
    readRate: 76,
    recipients: 398,
    status: '已发送',
  },
  {
    id: 'notification-5',
    title: '大学英语口语展示分组确认',
    content: '请各班学习委员核对口语展示分组名单，如有遗漏请于本周三前联系任课教师。',
    channels: ['站内信', '邮件'],
    audience: '大学英语 III · 全体学生',
    courseId: 'course-english',
    sentAt: '11 月 27 日 14:05',
    readRate: 88,
    recipients: 84,
    status: '已发送',
  },
]

export function createSeedData(): AppData {
  const random = mulberry32(20261201)
  const initialStudents = createStudents(random)
  const courses = createCourses(initialStudents)
  const students = syncStudentAcademicSummary(initialStudents, courses)
  return {
    students,
    teachers,
    courses,
    notifications,
  }
}

export function createEmptyStudent(
  input: Pick<Student, 'name' | 'studentNo' | 'className' | 'major' | 'email' | 'phone'>,
): Student {
  return {
    id: `student-${Date.now()}`,
    name: input.name,
    studentNo: input.studentNo,
    className: input.className,
    major: input.major,
    email: input.email,
    phone: input.phone,
    gender: '男',
    gpa: 0,
    credits: 0,
    status: '在读',
    awards: [],
    competitions: [],
    exchanges: [],
    violations: [],
  }
}

export function createDefaultGrade(studentId: string): GradeRecord {
  return {
    studentId,
    usual: 0,
    midterm: 0,
    final: 0,
    total: 0,
    letter: 'F',
    gradePoint: 0,
    updatedAt: '尚未录入',
  }
}
