import { useMemo, useState, type FormEvent } from 'react'
import {
  BellRing,
  BookOpenCheck,
  Check,
  CheckCheck,
  ChevronRight,
  Mail,
  Megaphone,
  MessageSquareText,
  Send,
  Smartphone,
  Users,
} from 'lucide-react'
import type { AppData, NotificationChannel, TeachingNotification } from '../types'
import { Modal, ProgressBar, StatusBadge } from '../components/ui'

interface NotificationsProps {
  data: AppData
  addNotification: (notification: TeachingNotification) => void
  onToast: (message: string) => void
}

type AudienceType = 'students' | 'teachers' | 'course'

const channelOptions: Array<{
  value: NotificationChannel
  label: string
  description: string
  icon: typeof Mail
}> = [
  { value: '站内信', label: '站内信', description: '应用内即时触达', icon: MessageSquareText },
  { value: '邮件', label: '邮件', description: '发送至校园邮箱', icon: Mail },
  { value: '短信', label: '短信', description: '紧急事项优先', icon: Smartphone },
]

const initialForm = {
  title: '',
  content: '',
  audienceType: 'course' as AudienceType,
  courseId: '',
  channels: ['站内信', '邮件'] as NotificationChannel[],
}

export function Notifications({ data, addNotification, onToast }: NotificationsProps) {
  const [form, setForm] = useState({ ...initialForm, courseId: data.courses[0]?.id ?? '' })
  const [selectedNotification, setSelectedNotification] = useState<TeachingNotification | null>(null)
  const [filterChannel, setFilterChannel] = useState<'全部' | NotificationChannel>('全部')

  const selectedCourse = data.courses.find((course) => course.id === form.courseId)
  const recipientCount =
    form.audienceType === 'students'
      ? data.students.length
      : form.audienceType === 'teachers'
        ? data.teachers.length
        : selectedCourse?.studentIds.length ?? 0
  const audienceLabel =
    form.audienceType === 'students'
      ? '计算机学院 · 全体学生'
      : form.audienceType === 'teachers'
        ? '计算机学院 · 全体教师'
        : `${selectedCourse?.name ?? '课程'} · 全体学生`

  const filteredHistory = useMemo(() => {
    if (filterChannel === '全部') return data.notifications
    return data.notifications.filter((notification) => notification.channels.includes(filterChannel))
  }, [data.notifications, filterChannel])

  const totalRecipients = data.notifications.reduce((sum, item) => sum + item.recipients, 0)
  const averageReadRate =
    data.notifications.reduce((sum, item) => sum + item.readRate, 0) / Math.max(1, data.notifications.length)

  const toggleChannel = (channel: NotificationChannel) => {
    setForm((current) => ({
      ...current,
      channels: current.channels.includes(channel)
        ? current.channels.filter((item) => item !== channel)
        : [...current.channels, channel],
    }))
  }

  const handleSend = (event: FormEvent) => {
    event.preventDefault()
    if (!form.title.trim() || !form.content.trim()) {
      onToast('请填写通知标题和正文')
      return
    }
    if (form.channels.length === 0) {
      onToast('请至少选择一种发送渠道')
      return
    }
    const notification: TeachingNotification = {
      id: `notification-${Date.now()}`,
      title: form.title.trim(),
      content: form.content.trim(),
      channels: form.channels,
      audience: audienceLabel,
      courseId: form.audienceType === 'course' ? form.courseId : undefined,
      sentAt: '刚刚',
      readRate: 0,
      recipients: recipientCount,
      status: '已发送',
    }
    addNotification(notification)
    setForm({ ...initialForm, courseId: data.courses[0]?.id ?? '' })
    onToast(`通知已进入发送队列，将触达 ${recipientCount} 人`)
  }

  return (
    <div className="page notifications-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow"><BellRing size={14} />通知中心</p>
          <h1>多渠道消息触达</h1>
          <p className="page-subtitle">面向教师与学生发送站内信、邮件和短信，集中追踪送达与阅读情况。</p>
        </div>
        <StatusBadge tone="success">消息服务运行正常</StatusBadge>
      </section>

      <section className="notification-summary-grid">
        <article><span className="mini-stat-icon mint"><Send size={19} /></span><div><small>累计触达</small><strong>{totalRecipients}</strong></div><em>人次</em></article>
        <article><span className="mini-stat-icon blue"><CheckCheck size={19} /></span><div><small>平均阅读率</small><strong>{averageReadRate.toFixed(1)}%</strong></div><em>持续提升</em></article>
        <article><span className="mini-stat-icon amber"><BellRing size={19} /></span><div><small>今日通知</small><strong>{data.notifications.filter((item) => item.sentAt.includes('今天')).length}</strong></div><em>3 个渠道</em></article>
        <article><span className="mini-stat-icon coral"><Users size={19} /></span><div><small>接收对象</small><strong>{data.students.length + data.teachers.length}</strong></div><em>教师与学生</em></article>
      </section>

      <section className="notification-layout">
        <form className="panel compose-panel" onSubmit={handleSend}>
          <header className="panel-header">
            <div><h2>撰写新通知</h2><p>编辑内容并选择接收对象</p></div>
            <span className="compose-icon"><Megaphone size={18} /></span>
          </header>

          <div className="compose-form">
            <label className="form-field">
              <span>通知标题</span>
              <input
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="请输入清晰、简洁的通知标题"
                maxLength={48}
              />
              <small className="field-counter">{form.title.length} / 48</small>
            </label>

            <label className="form-field">
              <span>通知正文</span>
              <textarea
                rows={6}
                value={form.content}
                onChange={(event) => setForm({ ...form, content: event.target.value })}
                placeholder="填写时间、地点、要求等关键信息..."
                maxLength={280}
              />
              <small className="field-counter">{form.content.length} / 280</small>
            </label>

            <div className="audience-block">
              <span className="form-label">接收对象</span>
              <div className="audience-tabs">
                <button type="button" className={form.audienceType === 'course' ? 'active' : ''} onClick={() => setForm({ ...form, audienceType: 'course' })}>课程学生</button>
                <button type="button" className={form.audienceType === 'students' ? 'active' : ''} onClick={() => setForm({ ...form, audienceType: 'students' })}>全体学生</button>
                <button type="button" className={form.audienceType === 'teachers' ? 'active' : ''} onClick={() => setForm({ ...form, audienceType: 'teachers' })}>全体教师</button>
              </div>
              {form.audienceType === 'course' ? (
                <select value={form.courseId} onChange={(event) => setForm({ ...form, courseId: event.target.value })}>
                  {data.courses.map((course) => <option key={course.id} value={course.id}>{course.name} · {course.code}</option>)}
                </select>
              ) : null}
              <div className="audience-result">
                <Users size={15} />
                将发送给 <strong>{recipientCount}</strong> 人 · {audienceLabel}
              </div>
            </div>

            <div className="channel-block">
              <span className="form-label">发送渠道</span>
              <div className="channel-options">
                {channelOptions.map((option) => {
                  const Icon = option.icon
                  const checked = form.channels.includes(option.value)
                  return (
                    <button
                      type="button"
                      key={option.value}
                      className={checked ? 'active' : ''}
                      onClick={() => toggleChannel(option.value)}
                    >
                      <span className="channel-icon"><Icon size={17} /></span>
                      <span><strong>{option.label}</strong><small>{option.description}</small></span>
                      <span className="check-box">{checked ? <Check size={13} /> : null}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <footer className="compose-footer">
            <span><span className="live-dot" /> 预计 3 秒内完成投递</span>
            <button type="submit" className="button button-primary">
              <Send size={16} />
              立即发送
            </button>
          </footer>
        </form>

        <div className="notification-history">
          <article className="panel message-preview">
            <header className="panel-header">
              <div><h2>内容预览</h2><p>学生 / 教师接收端样式</p></div>
              <span className="preview-device">移动端</span>
            </header>
            <div className="phone-preview">
              <div className="phone-topline"><span>09:41</span><span>5G ▮▮▮</span></div>
              <div className="phone-app-head"><span className="brand-mark mini">知</span><strong>知序教务</strong><span>•••</span></div>
              <div className="preview-message">
                <span className="preview-badge"><Megaphone size={13} /> 教学通知</span>
                <h3>{form.title || '通知标题将在这里显示'}</h3>
                <p>{form.content || '填写正文后，可在此预览教师与学生收到的通知内容。'}</p>
                <div className="preview-meta">
                  <span><BookOpenCheck size={13} /> {audienceLabel}</span>
                  <span>刚刚</span>
                </div>
              </div>
              <div className="preview-action">查看详情 <ChevronRight size={14} /></div>
            </div>
          </article>

          <article className="panel history-panel">
            <header className="panel-header">
              <div><h2>发送记录</h2><p>共 {data.notifications.length} 条历史通知</p></div>
              <select value={filterChannel} onChange={(event) => setFilterChannel(event.target.value as typeof filterChannel)} aria-label="按渠道筛选">
                <option>全部</option>
                <option>站内信</option>
                <option>邮件</option>
                <option>短信</option>
              </select>
            </header>
            <div className="history-list">
              {filteredHistory.map((notification) => (
                <button type="button" className="history-item" key={notification.id} onClick={() => setSelectedNotification(notification)}>
                  <span className="history-icon"><Megaphone size={16} /></span>
                  <span className="history-copy">
                    <strong>{notification.title}</strong>
                    <small>{notification.audience} · {notification.sentAt}</small>
                    <span className="channel-tags">
                      {notification.channels.map((channel) => <em key={channel}>{channel}</em>)}
                    </span>
                  </span>
                  <span className="history-read">
                    <strong>{notification.readRate}%</strong>
                    <ProgressBar value={notification.readRate} />
                    <small>{notification.recipients} 人</small>
                  </span>
                </button>
              ))}
            </div>
          </article>
        </div>
      </section>

      <Modal
        open={Boolean(selectedNotification)}
        title={selectedNotification?.title ?? ''}
        description={selectedNotification ? `${selectedNotification.sentAt} · ${selectedNotification.audience}` : ''}
        onClose={() => setSelectedNotification(null)}
      >
        {selectedNotification ? (
          <div className="notification-detail">
            <p>{selectedNotification.content}</p>
            <div className="notification-detail-stats">
              <span><small>接收人数</small><strong>{selectedNotification.recipients}</strong></span>
              <span><small>阅读率</small><strong>{selectedNotification.readRate}%</strong></span>
              <span><small>发送渠道</small><strong>{selectedNotification.channels.join(' / ')}</strong></span>
            </div>
            <div className="delivery-track">
              <span className="done"><Check size={13} />进入队列</span>
              <i />
              <span className="done"><Check size={13} />渠道投递</span>
              <i />
              <span className="done"><Check size={13} />送达完成</span>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
