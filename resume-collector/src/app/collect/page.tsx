'use client'

import { useState, useRef, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Send, CheckCircle, Home, BarChart3, Sparkles } from 'lucide-react'
import ConsentModal from '@/components/ConsentModal'
import VoiceInput from '@/components/VoiceInput'
import ProgressBar from '@/components/ProgressBar'
import { toast } from 'sonner'
import Link from 'next/link'

// ── 类型 ─────────────────────────────────────────────────
interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface Internship {
  company?: string
  role?: string
  duration?: string
  description?: string
}

interface Project {
  name?: string
  description?: string
  tech?: string
}

interface ProfileData {
  name?: string | null
  phone?: string | null
  email?: string | null
  school?: string | null
  major?: string | null
  degree?: string | null
  graduation_year?: string | null
  gpa?: string | null
  skills?: string[]
  internships?: Internship[]
  projects?: Project[]
  awards?: string[]
  job_intention?: string | null
  expected_city?: string | null
  completion_rate?: number
}

// ── 安全字符串提取：处理 PDF 解析器返回对象而非字符串的情况 ─────
// 例如 school 可能是 {name:"清华大学", location:"北京"}，internship.company 可能是对象
function toStr(val: unknown): string | null {
  if (val === null || val === undefined) return null
  if (typeof val === 'string') return val.trim() || null
  if (typeof val === 'number' || typeof val === 'boolean') return String(val)
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>
    // 优先取语义明确的 name/text/value/label 字段
    for (const key of ['name', 'text', 'value', 'label', 'title']) {
      if (typeof obj[key] === 'string' && obj[key]) return (obj[key] as string).trim()
    }
    // 兜底：把所有字符串值拼接
    const parts = Object.values(obj).filter((v): v is string => typeof v === 'string' && !!v)
    return parts.join(' ').trim() || null
  }
  return null
}

// 把任意来源的 profileData 规范化为内部 ProfileData 类型，防止对象型字段渲染崩溃
function normalizeProfileData(raw: unknown): ProfileData {
  if (!raw || typeof raw !== 'object') return {}
  const d = raw as Record<string, unknown>

  const internships: Internship[] = Array.isArray(d.internships)
    ? d.internships.map((item) => {
        const i = (item ?? {}) as Record<string, unknown>
        return {
          company:     toStr(i.company)     ?? undefined,
          role:        toStr(i.role)        ?? undefined,
          duration:    toStr(i.duration)    ?? undefined,
          description: toStr(i.description) ?? undefined,
        }
      })
    : []

  const projects: Project[] = Array.isArray(d.projects)
    ? d.projects.map((item) => {
        const p = (item ?? {}) as Record<string, unknown>
        return {
          name:        toStr(p.name)        ?? undefined,
          description: toStr(p.description) ?? undefined,
          tech:        toStr(p.tech)        ?? undefined,
        }
      })
    : []

  const skills: string[] = Array.isArray(d.skills)
    ? d.skills.map(toStr).filter((s): s is string => s !== null)
    : []

  const awards: string[] = Array.isArray(d.awards)
    ? d.awards.map(toStr).filter((s): s is string => s !== null)
    : []

  return {
    name:            toStr(d.name),
    phone:           toStr(d.phone),
    email:           toStr(d.email),
    school:          toStr(d.school),
    major:           toStr(d.major),
    degree:          toStr(d.degree),
    graduation_year: toStr(d.graduation_year),
    gpa:             toStr(d.gpa),
    job_intention:   toStr(d.job_intention),
    expected_city:   toStr(d.expected_city),
    skills:          skills.length   ? skills      : undefined,
    awards:          awards.length   ? awards      : undefined,
    internships:     internships.length ? internships : undefined,
    projects:        projects.length ? projects    : undefined,
    completion_rate: typeof d.completion_rate === 'number' ? d.completion_rate : undefined,
  }
}

// ── Bug3修复：客户端根据实际填写字段计算完成度（不依赖 Claude 的自报）──
function calcCompletionRate(data: ProfileData | null): number {
  if (!data) return 0
  const checks: boolean[] = [
    !!data.name,
    !!data.phone,
    !!data.email,
    !!data.school,
    !!data.major,
    !!data.degree,
    !!data.graduation_year,
    !!data.gpa,
    !!(data.skills?.length),
    !!(data.internships?.length),
    !!(data.projects?.length),
    !!data.job_intention,
    !!data.expected_city,
  ]
  const filled = checks.filter(Boolean).length
  return Math.round((filled / checks.length) * 100)
}

// ── 将预填数据构建为注入 system prompt 的上下文字符串 ────────
function buildPrefilledContext(data: ProfileData): string {
  const filled: string[] = []
  const missing: string[] = []

  const simpleFields: [keyof ProfileData, string][] = [
    ['name', '姓名'], ['phone', '手机'], ['email', '邮箱'],
    ['school', '学校'], ['major', '专业'], ['degree', '学历'],
    ['graduation_year', '毕业年份'], ['gpa', 'GPA'],
    ['job_intention', '求职意向'], ['expected_city', '期望城市'],
  ]

  for (const [key, label] of simpleFields) {
    const val = data[key]
    if (val) filled.push(`${label}：${val}`)
    else missing.push(label)
  }

  // skills / awards（字符串数组）
  if (data.skills?.length) filled.push(`技能/证书：${data.skills.join('、')}`)
  else missing.push('技能/证书')

  if (data.awards?.length) filled.push(`获奖情况：${data.awards.join('、')}`)
  else missing.push('获奖情况')

  // internships（对象数组，逐条格式化）
  if (data.internships?.length) {
    const lines = [`实习经历（共 ${data.internships.length} 段）：`]
    data.internships.forEach((intern, i) => {
      const header = [intern.company, intern.role, intern.duration].filter(Boolean).join(' | ')
      lines.push(`  ${i + 1}. ${header || '（信息不完整）'}`)
      if (intern.description) lines.push(`     工作内容：${intern.description}`)
    })
    filled.push(lines.join('\n'))
  } else {
    missing.push('实习/科研经历')
  }

  // projects（对象数组，逐条格式化）
  if (data.projects?.length) {
    const lines = [`项目经历（共 ${data.projects.length} 个）：`]
    data.projects.forEach((proj, i) => {
      const techNote = proj.tech ? `（技术栈：${proj.tech}）` : ''
      lines.push(`  ${i + 1}. ${proj.name || '（未命名）'}${techNote}`)
      if (proj.description) lines.push(`     项目介绍：${proj.description}`)
    })
    filled.push(lines.join('\n'))
  } else {
    missing.push('项目经历')
  }

  if (!filled.length) return ''

  const missingNote = missing.length
    ? `【待补充字段】${missing.join('、')}\n`
    : '【所有主要字段均已填写】只需确认细节即可\n'

  return `【预填简历数据 — 请务必遵守以下指示】
该学生已通过上传简历完成了部分信息提取，以下内容已知，不要重复询问：

${filled.join('\n')}

${missingNote}
【对话策略 — 严格执行】
1. 开场时用1句话确认已知的关键信息（姓名、学校等），语气轻松，例如："我看到你是来自XX大学的XX同学👋"
2. 不要问已知字段（如已有实习经历则不要再问"你有实习经历吗？"）
3. 对已有的实习/项目，可追问更多细节（如工作成果、技术亮点）
4. 直接从【待补充字段】开始引导采集，跳过已知信息
5. 若所有字段都已填写，则直接确认信息并引导学生补充细节或提交`
}

// ── 提交成功全屏页 ─────────────────────────────────────────
function SuccessPage({ profileData }: { profileData: ProfileData | null }) {
  const router = useRouter()
  const name = profileData?.name
  const school = profileData?.school
  const rate = calcCompletionRate(profileData)

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex flex-col items-center justify-center px-4 py-16">
      {/* 动画勾选图标 */}
      <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mb-6 shadow-sm">
        <CheckCircle className="h-11 w-11 text-green-600" />
      </div>

      <h1 className="text-2xl font-bold text-gray-900 mb-2">简历采集完成！</h1>
      <p className="text-gray-500 text-base mb-8 text-center">
        {name ? `${name}，你的` : '你的'}简历信息已成功提交，就业指导中心老师将尽快与您联系。
      </p>

      {/* 采集摘要卡片 */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-6 py-5 w-full max-w-sm mb-8 space-y-2">
        <p className="text-sm font-semibold text-gray-600 mb-3">采集摘要</p>
        {name && <InfoRow label="姓名" value={name} />}
        {school && <InfoRow label="学校" value={school} />}
        {profileData?.major && <InfoRow label="专业" value={profileData.major} />}
        {profileData?.degree && <InfoRow label="学历" value={profileData.degree} />}
        {profileData?.graduation_year && <InfoRow label="毕业年份" value={`${profileData.graduation_year}届`} />}
        <div className="pt-2 border-t mt-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-500">信息完整度</span>
            <span className={`font-bold ${rate >= 80 ? 'text-green-600' : 'text-blue-600'}`}>{rate}%</span>
          </div>
          <div className="mt-1.5 h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-green-400 to-green-600 rounded-full transition-all"
              style={{ width: `${rate}%` }}
            />
          </div>
        </div>
      </div>

      {/* 操作按钮 */}
      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
        <Button
          variant="outline"
          className="flex-1 gap-2"
          onClick={() => router.push('/')}
        >
          <Home className="h-4 w-4" />
          返回首页
        </Button>
        <Link href="/match" className="flex-1">
          <Button className="w-full gap-2 bg-purple-600 hover:bg-purple-700">
            <Sparkles className="h-4 w-4" />
            岗位匹配分析
          </Button>
        </Link>
        <Link href="/admin" className="flex-1">
          <Button variant="outline" className="w-full gap-2 border-gray-300 text-gray-600">
            <BarChart3 className="h-4 w-4" />
            管理后台
          </Button>
        </Link>
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-400">{label}</span>
      <span className="text-gray-700 font-medium">{value}</span>
    </div>
  )
}

// ── 主聊天页面 ────────────────────────────────────────────
function CollectPageInner() {
  const searchParams = useSearchParams()
  const [showConsent, setShowConsent] = useState(true)
  // messages: 显示在聊天界面的消息（不含隐藏的触发/上下文消息）
  const [messages, setMessages] = useState<Message[]>([])
  // apiHistory: 发给 Claude API 的完整消息历史（含隐藏的初始上下文）
  const [apiHistory, setApiHistory] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [profileData, setProfileData] = useState<ProfileData | null>(null)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  // 保存预填上下文，用于每次 API 调用都携带（确保 Claude 始终知道预填数据）
  const [prefilledContext, setPrefilledContext] = useState<string | undefined>()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const startConversation = async (prefilledData?: ProfileData) => {
    setShowConsent(false)
    setLoading(true)

    // Bug1修复：立即把预填数据写入 profileData，确保进度条马上显示正确完成度
    if (prefilledData) {
      setProfileData(prefilledData)
    }

    // 构建预填上下文（注入到 system prompt，保证 Claude 从头知晓）
    let context: string | undefined
    if (prefilledData) {
      const ctx = buildPrefilledContext(prefilledData)
      if (ctx) {
        context = ctx
        setPrefilledContext(ctx)
      }
    }

    // 触发消息：简洁，无需重复数据（数据已在 system prompt 中）
    const triggerMsg: Message = { role: 'user', content: '开始简历采集' }

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [triggerMsg],
          prefilledContext: context,
        }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)

      const assistantMsg: Message = { role: 'assistant', content: data.content }
      // UI 只显示小C的第一条消息，触发消息对用户不可见
      setMessages([assistantMsg])
      setApiHistory([triggerMsg, assistantMsg])
      if (data.profileData) setProfileData(normalizeProfileData(data.profileData))
    } catch {
      toast.error('连接AI助手失败，请刷新页面重试')
    } finally {
      setLoading(false)
    }
  }

  const handleConsent = async () => {
    let prefilledData: ProfileData | undefined

    // 优先从 sessionStorage 读取（来自 /review 页面确认后的数据）
    const stored = sessionStorage.getItem('confirmedResume')
    if (stored) {
      try {
        // normalizeProfileData 把对象型字段（如 school:{name,location}）转成字符串
        prefilledData = normalizeProfileData(JSON.parse(stored))
        sessionStorage.removeItem('confirmedResume')
      } catch { /* 忽略 */ }
    }

    // 兜底：兼容旧的 URL params 方式
    if (!prefilledData) {
      const prefilledParam = searchParams.get('prefilled')
      if (prefilledParam) {
        try {
          prefilledData = normalizeProfileData(JSON.parse(decodeURIComponent(prefilledParam)))
        } catch { /* 忽略 */ }
      }
    }

    await startConversation(prefilledData)
  }

  const sendMessage = async () => {
    if (!input.trim() || loading) return

    const userMsg: Message = { role: 'user', content: input.trim() }
    const newDisplayed = [...messages, userMsg]
    const newApiHistory = [...apiHistory, userMsg]
    setMessages(newDisplayed)
    setApiHistory(newApiHistory)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newApiHistory,
          prefilledContext, // 每次都携带，确保 Claude 记住预填数据
        }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)

      const assistantMsg: Message = { role: 'assistant', content: data.content }
      setMessages([...newDisplayed, assistantMsg])
      setApiHistory([...newApiHistory, assistantMsg])
      if (data.profileData) setProfileData(normalizeProfileData(data.profileData))
    } catch {
      toast.error('发送失败，请重试')
      setMessages(messages)
      setApiHistory(apiHistory)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (saving) return
    setSaving(true)
    try {
      // 用客户端计算值覆盖 Claude 自报的 completion_rate，确保与实际字段一致
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { completion_rate: _ignore, ...profileFields } = profileData ?? {}
      const computedRate = calcCompletionRate(profileData)

      const payload = {
        ...profileFields,
        completion_rate: computedRate,    // 客户端计算值写入 Supabase
        raw_conversation: apiHistory,
        consent_given: true,
        collection_method: 'chat',
      }
      console.log('[handleSave] 即将提交数据：', payload)

      const res = await fetch('/api/save-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      console.log('[handleSave] 接口返回：', data)

      if (data.error) throw new Error(data.error)
      setSaved(true) // 触发全屏完成页
    } catch (err) {
      console.error('[handleSave] 保存失败：', err)
      toast.error(err instanceof Error ? err.message : '保存失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  // ── 提交成功：渲染全屏完成页，不再显示对话 ──
  if (saved) {
    return <SuccessPage profileData={profileData} />
  }

  const completionRate = calcCompletionRate(profileData)

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <ConsentModal open={showConsent} onAccept={handleConsent} />

      {/* 头部进度 */}
      {!showConsent && (
        <ProgressBar completionRate={completionRate} profileData={profileData} />
      )}

      {/* 聊天区域 */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold mr-2 shrink-0 mt-1">
                小C
              </div>
            )}
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white rounded-br-none'
                  : 'bg-white text-gray-800 shadow-sm rounded-bl-none border'
              }`}
            >
              {/* Bug2修复：客户端二次过滤，防止 <<<JSON>>> 标记意外透出 */}
              {msg.content.replace(/<<<JSON>>>[\s\S]*?(<<<\/JSON>>>|$)/g, '').trim()}
            </div>
          </div>
        ))}

        {/* 打字指示器 */}
        {loading && (
          <div className="flex justify-start">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold mr-2 shrink-0">
              小C
            </div>
            <div className="bg-white rounded-2xl rounded-bl-none px-4 py-3 shadow-sm border">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          </div>
        )}

        {/* 完成采集按钮：小C发出开场白后即持续显示，不依赖完成度 */}
        {messages.length >= 1 && (
          <div className="flex justify-center pt-2">
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-green-600 hover:bg-green-700 gap-2 shadow-sm"
            >
              <CheckCircle className="h-4 w-4" />
              {saving ? '保存中...' : `确认提交简历（完成度 ${completionRate}%）`}
            </Button>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* 输入区域 */}
      {!showConsent && (
        <div className="border-t bg-white px-4 py-3">
          <div className="flex gap-2 items-end max-w-2xl mx-auto">
            <Textarea
              value={input}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setInput(e.target.value)}
              onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage()
                }
              }}
              placeholder="输入你的回答... (Enter发送，Shift+Enter换行)"
              className="resize-none min-h-[44px] max-h-32"
              rows={1}
              disabled={loading}
            />
            <VoiceInput
              onResult={(text) => setInput((prev) => prev + text)}
              disabled={loading}
            />
            <Button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              size="icon"
              className="shrink-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function CollectPage() {
  return (
    <Suspense>
      <CollectPageInner />
    </Suspense>
  )
}
