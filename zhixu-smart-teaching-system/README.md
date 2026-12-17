# 知序 · 智慧教学管理系统

面向数据结构与算法基础课程项目的智慧教学管理系统。项目覆盖教师任课、成绩管理、作业批改、考勤、学生奖惩与竞赛、教师评教、综合排序、多渠道通知和可视化驾驶舱。

## 快速预览

不想装环境的话，直接双击打开 [`demo.html`](demo.html) 即可离线体验完整系统（单文件构建，JS/CSS/图标全部内联，无需 Node、无需联网）。数据保存在本机浏览器 `localStorage`。

## 项目规模

- 学生：84 名
- 教师：12 名
- 课程：4 门
- 每门课程：84 名学生、3 名任课教师
- 课程成绩记录：336 条

以上规模满足“同一门课程任课教师不少于 3 人、学生人数不少于 70 人”的要求。

## 主要功能

1. 教学驾驶舱：学生与教师规模、出勤率、待批改任务、课程运行趋势和待关注事项。
2. 课程与课堂：课程切换、成绩查询与录入、作业批改进度、考勤统计和 CSV 导出。
3. 学生档案：学生检索与筛选、课程成绩、绩点、奖励、竞赛、学术交流和不良记录管理。
4. 教师管理：教师任课信息、教学评价维度、每周课时、课程均分和评教排行。
5. 综合排行：学习绩点、课程成绩、教师评教和不良记录严重度排序。
6. 通知中心：按课程学生、全体学生或全体教师发送站内信、邮件和短信，并跟踪阅读率。
7. 算法与数据：展示哈希表、Trie、堆排序、优先队列和通知队列的设计与复杂度，支持实时检索测试。

## 核心数据结构

| 结构 | 用途 | 复杂度 |
| --- | --- | --- |
| 哈希表 | 按姓名、学号、工号、课程编号精确检索 | 平均 O(1) |
| Trie 树 | 姓名或编号片段的模糊查找 | O(m) |
| 最大堆 | 绩点、成绩、评教与严重度排序 | O(n log n) |
| 最小堆 | 驾驶舱待关注事项优先级提取 | O(log n) |
| 队列 | 通知发送任务排队 | 入队/出队 O(1) |

实现位置：

- `src/lib/structures.ts`：通用数据结构与算法（哈希表 211 桶 + djb2、Trie 后缀索引、原地堆排序、优先队列、循环队列）。
- `src/lib/analytics.ts`：搜索、排行、待办和统计口径。
- `src/data/seed.ts`：可复现的完整样例数据。
- `src/hooks/useAppData.ts`：数据变更与 `localStorage` 持久化。

## 技术栈

React 19 · TypeScript · Vite 8 · 纯前端（无后端，数据存 `localStorage`）· Playwright 冒烟测试

## 运行方式

环境要求：Node.js 20+。

```bash
npm install
npm run dev
```

打开终端中显示的本地地址，默认示例为 `http://localhost:5173/`。

生产构建：

```bash
npm run build
npm run preview
```

代码检查：

```bash
npm run lint
```

## 测试

先启动开发服务器，再运行 Playwright 冒烟测试：

```bash
npm run dev
npm run verify
```

测试会自动验证桌面端与移动端渲染、导航、成绩录入、全局搜索、排行切换、通知发送和规模约束，并将截图写入工作区 `work/screens`。

## 数据存储

- 业务数据保存在浏览器 `localStorage`，键名为 `zhixu-smart-teaching-v3`。
- 首次打开会自动生成完整样例数据。
- “算法与数据”页面支持导出完整 JSON 并恢复样例数据。
- 学生列表和课程成绩支持 CSV 导出。

## 页面预览

![教学驾驶舱](docs/screenshots/dashboard.png)

![课程与课堂](docs/screenshots/courses.png)

![综合排行](docs/screenshots/rankings.png)

![移动端](docs/screenshots/mobile.png)

课程设计说明见 [docs/course-design-report.md](docs/course-design-report.md)。
