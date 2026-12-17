import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir, stat } from 'node:fs/promises'
import { resolve } from 'node:path'

const browserCandidates = [
  process.env.PLAYWRIGHT_BROWSER_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean)

const executablePath = browserCandidates.find((candidate) => existsSync(candidate))
if (!executablePath) {
  throw new Error('未找到可用的 Edge/Chrome，请设置 PLAYWRIGHT_BROWSER_PATH')
}

const screenshotDir =
  process.env.SCREENSHOT_DIR ?? resolve(process.cwd(), '..', '..', 'work', 'screens')
const baseUrl = process.env.TEST_URL ?? 'http://127.0.0.1:4173/'
const errors = []

await mkdir(screenshotDir, { recursive: true })

const browser = await chromium.launch({
  executablePath,
  headless: true,
})

const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
})
const page = await context.newPage()
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`)
})
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))

const navigate = async (label) => {
  await page.locator('nav').getByRole('button', { name: label }).click()
  await page.waitForTimeout(350)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(100)
}

await page.goto(baseUrl, { waitUntil: 'networkidle' })
await page.waitForSelector('h1')
await page.screenshot({ path: `${screenshotDir}/dashboard-desktop.png`, fullPage: true })

const dashboardTitle = await page.locator('h1').first().textContent()
const statCards = await page.locator('.stat-card').count()
if (dashboardTitle !== '教学驾驶舱' || statCards !== 4) {
  throw new Error(`Dashboard assertion failed: ${dashboardTitle}, ${statCards}`)
}

await navigate(/课程与课堂/)
await page.waitForSelector('.course-workspace')
await page.screenshot({ path: `${screenshotDir}/courses-desktop.png`, fullPage: true })

const studentRows = await page.locator('.data-table tbody tr').count()
if (studentRows < 5) throw new Error(`Expected grade rows, got ${studentRows}`)

await page.getByRole('button', { name: '录入' }).first().click()
await page.waitForSelector('#grade-form')
const gradeInputs = page.locator('#grade-form input')
await gradeInputs.nth(0).fill('93')
await gradeInputs.nth(1).fill('91')
await gradeInputs.nth(2).fill('95')
await page.getByRole('button', { name: '保存成绩' }).click()
await page.waitForSelector('.toast')

await navigate(/学生档案/)
await page.waitForSelector('.student-table')
await page.screenshot({ path: `${screenshotDir}/students-desktop.png`, fullPage: true })
const allStudentRows = await page.locator('.student-table tbody tr').count()
if (allStudentRows !== 12) throw new Error(`Expected 12 paged students, got ${allStudentRows}`)

await page.getByLabel('全局搜索').fill('张明远')
await page.waitForSelector('.search-result')
const searchResultCount = await page.locator('.search-result').count()
await page.locator('.search-result').first().click()
await page.waitForSelector('.search-detail-card')
await page.waitForTimeout(220)
await page.screenshot({ path: `${screenshotDir}/search-modal.png`, fullPage: false })
await page.getByRole('button', { name: '关闭', exact: true }).click()

await navigate(/教师管理/)
await page.waitForSelector('.teacher-card-grid')
await page.screenshot({ path: `${screenshotDir}/teachers-desktop.png`, fullPage: true })

await navigate(/综合排行/)
await page.waitForSelector('.ranking-table')
await page.screenshot({ path: `${screenshotDir}/rankings-desktop.png`, fullPage: true })
await page.getByRole('button', { name: /不良记录/ }).first().click()
await page.waitForTimeout(400)
const violationHeading = await page.locator('.ranking-summary-panel h2').textContent()
if (violationHeading !== '不良记录严重度') throw new Error('Ranking metric switch failed')

await navigate(/通知中心/)
await page.waitForSelector('.compose-form')
await page.locator('.compose-form input').first().fill('课程设计答辩补充说明')
await page.locator('.compose-form textarea').fill('请各小组于 12 月 10 日前完成演示视频补充提交，答辩顺序将在课程群公布。')
await page.getByRole('button', { name: '立即发送' }).click()
await page.waitForSelector('.toast')
await page.screenshot({ path: `${screenshotDir}/notifications-desktop.png`, fullPage: true })

await navigate(/算法与数据/)
await page.waitForSelector('.benchmark-panel')
await page.getByRole('button', { name: '执行测试' }).click()
await page.waitForTimeout(200)
await page.screenshot({ path: `${screenshotDir}/algorithms-desktop.png`, fullPage: true })
const constraintBadges = await page.locator('.constraint-list .status-success').count()
if (constraintBadges !== 8) throw new Error(`Constraint badges expected 8, got ${constraintBadges}`)

const mobileContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  isMobile: true,
})
const mobilePage = await mobileContext.newPage()
mobilePage.on('pageerror', (error) => errors.push(`mobile pageerror: ${error.message}`))
await mobilePage.goto(baseUrl, { waitUntil: 'networkidle' })
await mobilePage.waitForSelector('h1')
await mobilePage.screenshot({ path: `${screenshotDir}/dashboard-mobile.png`, fullPage: true })
await mobilePage.getByRole('button', { name: '打开导航' }).click()
await mobilePage.waitForSelector('.sidebar-open')
await mobilePage.screenshot({ path: `${screenshotDir}/mobile-nav.png`, fullPage: false })
await mobilePage.getByRole('button', { name: /学生档案/ }).click()
await mobilePage.waitForSelector('.student-table')
await mobilePage.waitForTimeout(400)
await mobilePage.evaluate(() => window.scrollTo(0, 0))
await mobilePage.screenshot({ path: `${screenshotDir}/students-mobile.png`, fullPage: true })

const desktopSize = await stat(`${screenshotDir}/dashboard-desktop.png`)
const mobileSize = await stat(`${screenshotDir}/dashboard-mobile.png`)

console.log(JSON.stringify({
  dashboardTitle,
  statCards,
  searchResultCount,
  constraintBadges,
  screenshots: {
    dashboardDesktopBytes: desktopSize.size,
    dashboardMobileBytes: mobileSize.size,
  },
  errors,
}, null, 2))

await mobileContext.close()
await context.close()
await browser.close()

if (errors.length > 0) process.exitCode = 1
