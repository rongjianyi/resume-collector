'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ArrowLeft, Sparkles, Link2, ClipboardPaste, Loader2,
  CheckCircle2, AlertTriangle, Lightbulb, Tag,
  ChevronDown, RotateCcw, FileEdit,
} from 'lucide-react'
import Link from 'next/link'
import { Toaster } from '@/components/ui/sonner'
import { toast } from 'sonner'
import CustomizedResume, { type CustomResumeData } from '@/components/CustomizedResume'
import JobRecommendations from '@/components/JobRecommendations'

// ── 类型 ─────────────────────────────────────────────────
interface StudentRow {
  id: string
  name: string | null
  school: string | null
  major: string | null
  degree: string | null
  graduation_year: string | null
  gpa: string | null
  skills: string[] | null
  awards: string[] | null
  internships: { company?: string; role?: string; duration?: string; description?: string }[] | null
  projects: { name?: string; description?: string; tech?: string }[] | null
  job_intention: string | null
  expected_city: string | null
}

interface AnalysisResult {
  score: number
  summary: string
  strengths: { title: string; detail: string }[]
  gaps: { title: string; detail: string; severity: 'high' | 'medium' | 'low' }[]
  suggestions: { category: string; action: string; priority: 'high' | 'medium' | 'low' }[]
  keywords_matched: string[]
  keywords_missing: string[]
}

// ── 工具函数 ─────────────────────────────────────────────
function formatStudentResume(s: StudentRow): string {
  const lines: string[] = []
  if (s.name) lines.push(`姓名：${s.name}`)
  const edu = [s.school, s.major, s.degree, s.graduation_year ? `${s.graduation_year}届` : null].filter(Boolean)
  if (edu.length) lines.push(`教育背景：${edu.join(' | ')}`)
  if (s.gpa) lines.push(`GPA：${s.gpa}`)
  if (s.skills?.length) lines.push(`技能/证书：${s.skills.join('、')}`)
  if (s.awards?.length) lines.push(`获奖/荣誉：${s.awards.join('、')}`)
  if (s.internships?.length) {
    lines.push('\n实习经历：')
    for (const i of s.internships) {
      if (i.company || i.role) {
        lines.push(`- ${[i.company, i.role, i.duration].filter(Boolean).join(' | ')}`)
        if (i.description) lines.push(`  ${i.description}`)
      }
    }
  }
  if (s.projects?.length) {
    lines.push('\n项目经历：')
    for (const p of s.projects) {
      if (p.name) {
        lines.push(`- ${p.name}${p.tech ? `（${p.tech}）` : ''}`)
        if (p.description) lines.push(`  ${p.description}`)
      }
    }
  }
  const intent = [s.job_intention, s.expected_city ? `期望城市：${s.expected_city}` : null].filter(Boolean)
  if (intent.length) lines.push(`\n求职意向：${intent.join('，')}`)
  return lines.join('\n')
}

// ── 分数圆环 ─────────────────────────────────────────────
function ScoreCircle({ score }: { score: number }) {
  const [displayed, setDisplayed] = useState(0)
  const r = 52
  const circ = 2 * Math.PI * r

  useEffect(() => {
    let start: number | null = null
    const step = (ts: number) => {
      if (!start) start = ts
      const progress = Math.min((ts - start) / 1200, 1)
      setDisplayed(Math.round(progress * score))
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [score])

  const color = score >= 85 ? '#22c55e' : score >= 70 ? '#3b82f6' : score >= 55 ? '#f59e0b' : '#ef4444'
  const label = score >= 85 ? '非常匹配' : score >= 70 ? '比较匹配' : score >= 55 ? '基本匹配' : '差距较大'
  const offset = circ - (displayed / 100) * circ

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-32 h-32">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r={r} fill="none" stroke="#e5e7eb" strokeWidth="10" />
          <circle
            cx="60" cy="60" r={r} fill="none"
            stroke={color} strokeWidth="10"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold" style={{ color }}>{displayed}</span>
          <span className="text-xs text-gray-400">/ 100</span>
        </div>
      </div>
      <span className="mt-2 text-sm font-semibold" style={{ color }}>{label}</span>
    </div>
  )
}

// ── 严重程度 / 优先级配色 ────────────────────────────────
const severityMap = {
  high:   { bg: 'bg-red-50',    border: 'border-red-200',   text: 'text-red-700',   badge: 'bg-red-100 text-red-700',   label: '高' },
  medium: { bg: 'bg-amber-50',  border: 'border-amber-200', text: 'text-amber-700', badge: 'bg-amber-100 text-amber-700', label: '中' },
  low:    { bg: 'bg-yellow-50', border: 'border-yellow-200',text: 'text-yellow-700',badge: 'bg-yellow-100 text-yellow-700', label: '低' },
}
const priorityMap = {
  high:   { badge: 'bg-red-100 text-red-700',   label: '优先' },
  medium: { badge: 'bg-blue-100 text-blue-700',  label: '建议' },
  low:    { badge: 'bg-gray-100 text-gray-600',  label: '可选' },
}

// ── 主页面 ────────────────────────────────────────────────
function MatchPageInner() {
  const searchParams = useSearchParams()
  const preloadStudentId = searchParams.get('studentId')

  const [students, setStudents] = useState<StudentRow[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [resumeText, setResumeText] = useState('')

  const [jdUrl, setJdUrl] = useState('')
  const [jdText, setJdText] = useState('')
  const [fetchStatus, setFetchStatus] = useState<'idle' | 'loading' | 'ok' | 'warn'>('idle')
  const [fetchMsg, setFetchMsg] = useState('')

  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const resultRef = useRef<HTMLDivElement>(null)

  const [generating, setGenerating] = useState(false)
  const [customResume, setCustomResume] = useState<CustomResumeData | null>(null)
  const customResumeRef = useRef<HTMLDivElement>(null)
  const jdCardRef = useRef<HTMLDivElement>(null)

  // 岗位推荐：点击「以此 JD 匹配」时填入 JD 文本并滚动到 JD 区域
  const handleSelectJob = (jdContent: string) => {
    setJdText(jdContent)
    setResult(null)
    setCustomResume(null)
    setTimeout(() => jdCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100)
  }

  // 加载学生列表
  useEffect(() => {
    supabase
      .from('students')
      .select('id,name,school,major,degree,graduation_year,gpa,skills,awards,internships,projects,job_intention,expected_city')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setStudents(data as StudentRow[])
      })
  }, [])

  // 若 URL 带了 studentId，自动选中
  useEffect(() => {
    if (preloadStudentId && students.length > 0) {
      setSelectedId(preloadStudentId)
    }
  }, [preloadStudentId, students])

  // 选中学生时自动填充简历文本
  useEffect(() => {
    if (!selectedId) return
    const s = students.find((s) => s.id === selectedId)
    if (s) setResumeText(formatStudentResume(s))
  }, [selectedId, students])

  // 抓取 JD
  const fetchJd = async () => {
    if (!jdUrl.trim()) { toast.warning('请输入链接'); return }
    setFetchStatus('loading')
    setFetchMsg('正在抓取并提炼 JD 内容...')
    try {
      const res = await fetch('/api/fetch-jd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: jdUrl }),
      })
      const data = await res.json()
      if (data.success) {
        setJdText(data.text)
        if (data.warning) {
          // Claude 提炼失败，返回了原始文本
          setFetchStatus('warn')
          setFetchMsg(`${data.warning}`)
        } else {
          setFetchStatus('ok')
          setFetchMsg('AI 已自动提炼 JD 关键信息，请确认内容无误后再分析')
        }
      } else {
        setFetchStatus('warn')
        setFetchMsg(data.error ?? '抓取失败，请手动粘贴')
      }
    } catch {
      setFetchStatus('warn')
      setFetchMsg('请求异常，请手动粘贴 JD 文本')
    }
  }

  // 生成定制简历
  const generateResume = async () => {
    if (!resumeText.trim() || !jdText.trim()) return
    setGenerating(true)
    setCustomResume(null)
    try {
      const res = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText, jdText }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setCustomResume(data.result)
      setTimeout(() => customResumeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '生成失败，请重试')
    } finally {
      setGenerating(false)
    }
  }

  // 分析
  const analyze = async () => {
    if (!resumeText.trim()) { toast.warning('请先填写或选择学生简历'); return }
    if (!jdText.trim()) { toast.warning('请先填写岗位JD内容'); return }
    setAnalyzing(true)
    setResult(null)
    setCustomResume(null)
    try {
      const res = await fetch('/api/analyze-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText, jdText }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setResult(data.result)
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '分析失败，请重试')
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-center" />

      {/* 顶栏 */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/">
            <Button variant="ghost" size="sm" className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> 返回首页
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            <span className="font-semibold text-gray-800">岗位匹配分析</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">

        {/* 输入区 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* 左：学生简历 */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <span className="w-6 h-6 bg-blue-100 rounded-md flex items-center justify-center text-blue-600 text-xs font-bold">1</span>
                学生简历
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {students.length > 0 && (
                <div className="relative">
                  <select
                    value={selectedId}
                    onChange={(e) => setSelectedId(e.target.value)}
                    className="w-full h-9 pl-3 pr-8 border rounded-md text-sm bg-white appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-300"
                  >
                    <option value="">-- 从已采集学生中选择 --</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name ?? '（无姓名）'} · {s.school ?? '—'} · {s.major ?? '—'}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              )}
              <Textarea
                value={resumeText}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setResumeText(e.target.value)}
                placeholder={
                  students.length === 0
                    ? '暂无已采集学生，请直接粘贴简历文本...\n\n示例格式：\n姓名：张三\n学校：北京大学 | 计算机科学 | 本科 | 2025届\n技能：Python、React、MySQL\n实习：字节跳动 | 后端实习 | 2024.07-2024.09\n...'
                    : '选择学生后自动填充，或直接粘贴简历文本...'
                }
                rows={10}
                className="text-sm resize-none font-mono leading-relaxed"
              />
              <p className="text-xs text-gray-400 flex items-center gap-1">
                <ClipboardPaste className="h-3 w-3" />
                选择学生后自动格式化，也可直接修改或粘贴
              </p>
            </CardContent>
          </Card>

          {/* 右：岗位 JD */}
          <Card ref={jdCardRef}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <span className="w-6 h-6 bg-purple-100 rounded-md flex items-center justify-center text-purple-600 text-xs font-bold">2</span>
                招聘岗位 JD
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  value={jdUrl}
                  onChange={(e) => setJdUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchJd()}
                  placeholder="粘贴招聘链接（Boss/智联/拉勾/51job...）"
                  className="text-sm"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchJd}
                  disabled={fetchStatus === 'loading'}
                  className="shrink-0 gap-1"
                >
                  {fetchStatus === 'loading' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" />
                  )}
                  抓取
                </Button>
              </div>

              {/* 抓取状态提示 */}
              {fetchMsg && (
                <div className={`flex items-start gap-2 rounded-md px-3 py-2 text-xs ${
                  fetchStatus === 'ok'
                    ? 'bg-green-50 text-green-700'
                    : 'bg-amber-50 text-amber-700'
                }`}>
                  {fetchStatus === 'ok'
                    ? <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    : <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />}
                  <span>{fetchMsg}</span>
                </div>
              )}

              <Textarea
                value={jdText}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setJdText(e.target.value)}
                placeholder={`直接粘贴 JD 全文到这里...\n\n提示：大多数招聘网站使用动态加载，抓取可能失败，建议手动复制岗位描述粘贴过来。`}
                rows={10}
                className="text-sm resize-none leading-relaxed"
              />
              <p className="text-xs text-gray-400 flex items-center gap-1">
                <ClipboardPaste className="h-3 w-3" />
                内容越完整，分析越准确
              </p>
            </CardContent>
          </Card>
        </div>

        {/* AI 岗位推荐 */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex-1 border-t border-dashed border-gray-200" />
            <span className="text-xs text-gray-400 whitespace-nowrap">或者先让 AI 推荐合适岗位</span>
            <div className="flex-1 border-t border-dashed border-gray-200" />
          </div>
          <JobRecommendations resumeText={resumeText} onSelectJob={handleSelectJob} />
          <div className="flex items-center gap-3">
            <div className="flex-1 border-t border-dashed border-gray-200" />
            <span className="text-xs text-gray-400 whitespace-nowrap">填写 JD 后开始精准匹配</span>
            <div className="flex-1 border-t border-dashed border-gray-200" />
          </div>
        </div>

        {/* 分析按钮 */}
        <div className="flex justify-center">
          <Button
            onClick={analyze}
            disabled={analyzing || !resumeText.trim() || !jdText.trim()}
            size="lg"
            className="gap-2 px-10 bg-purple-600 hover:bg-purple-700 text-base"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                AI 分析中，约需10秒...
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                开始匹配分析
              </>
            )}
          </Button>
        </div>

        {/* ── 分析结果 ────────────────────────────────────── */}
        {result && (
          <div ref={resultRef} className="space-y-5 pb-12">

            {/* 分数总览卡 */}
            <Card className="overflow-hidden">
              <div className="bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-4 flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm">匹配分析结果</p>
                  <h2 className="text-white text-xl font-bold mt-0.5">综合匹配度评估</h2>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setResult(null)}
                  className="text-purple-200 hover:text-white hover:bg-white/10 gap-1.5"
                >
                  <RotateCcw className="h-4 w-4" /> 重新分析
                </Button>
              </div>
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <ScoreCircle score={result.score} />
                  <div className="flex-1 text-center sm:text-left">
                    <p className="text-gray-600 text-base leading-relaxed">{result.summary}</p>
                    <div className="mt-4 flex flex-wrap gap-3 justify-center sm:justify-start">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">{result.strengths.length}</div>
                        <div className="text-xs text-gray-400">优势项</div>
                      </div>
                      <div className="w-px bg-gray-200" />
                      <div className="text-center">
                        <div className="text-2xl font-bold text-red-500">{result.gaps.length}</div>
                        <div className="text-xs text-gray-400">差距项</div>
                      </div>
                      <div className="w-px bg-gray-200" />
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">{result.suggestions.length}</div>
                        <div className="text-xs text-gray-400">改进建议</div>
                      </div>
                      <div className="w-px bg-gray-200" />
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600">{result.keywords_matched.length}</div>
                        <div className="text-xs text-gray-400">关键词匹配</div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 优势 & 差距 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* 优势 */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2 text-green-700">
                    <CheckCircle2 className="h-5 w-5" />
                    匹配优势
                    <Badge className="ml-auto bg-green-100 text-green-700 text-xs">
                      {result.strengths.length} 项
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {result.strengths.map((s, i) => (
                    <div key={i} className="flex gap-3 p-3 rounded-lg bg-green-50 border border-green-100">
                      <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center text-white text-xs font-bold shrink-0 mt-0.5">
                        {i + 1}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-green-800">{s.title}</p>
                        <p className="text-xs text-green-700 mt-0.5 leading-relaxed">{s.detail}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* 差距 */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2 text-red-600">
                    <AlertTriangle className="h-5 w-5" />
                    差距与不足
                    <Badge className="ml-auto bg-red-100 text-red-600 text-xs">
                      {result.gaps.length} 项
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {result.gaps.map((g, i) => {
                    const s = severityMap[g.severity] ?? severityMap.medium
                    return (
                      <div key={i} className={`flex gap-3 p-3 rounded-lg ${s.bg} border ${s.border}`}>
                        <div className="shrink-0 mt-0.5">
                          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${s.badge}`}>
                            {s.label}
                          </span>
                        </div>
                        <div>
                          <p className={`text-sm font-semibold ${s.text}`}>{g.title}</p>
                          <p className={`text-xs mt-0.5 leading-relaxed ${s.text} opacity-80`}>{g.detail}</p>
                        </div>
                      </div>
                    )
                  })}
                </CardContent>
              </Card>
            </div>

            {/* 改进建议 */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2 text-blue-700">
                  <Lightbulb className="h-5 w-5" />
                  针对该岗位的简历改进建议
                  <Badge className="ml-auto bg-blue-100 text-blue-700 text-xs">
                    {result.suggestions.length} 条
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {result.suggestions.map((sg, i) => {
                    const p = priorityMap[sg.priority] ?? priorityMap.medium
                    return (
                      <div key={i} className="flex gap-4 p-4 rounded-xl bg-blue-50 border border-blue-100">
                        <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="text-xs font-medium text-blue-600 bg-white border border-blue-200 rounded px-2 py-0.5">
                              {sg.category}
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.badge}`}>
                              {p.label}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 leading-relaxed">{sg.action}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            {/* 关键词分析 */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2 text-gray-700">
                  <Tag className="h-5 w-5" />
                  关键词匹配分析
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                      ✓ 已匹配 {result.keywords_matched.length} 个
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {result.keywords_matched.map((kw, i) => (
                      <span key={i} className="px-3 py-1 rounded-full text-sm bg-green-100 text-green-700 border border-green-200 font-medium">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="border-t pt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                      ✗ 缺失 {result.keywords_missing.length} 个
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {result.keywords_missing.map((kw, i) => (
                      <span key={i} className="px-3 py-1 rounded-full text-sm bg-red-50 text-red-600 border border-red-200 font-medium">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 匹配率进度条 */}
                <div className="border-t pt-4">
                  <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                    <span>关键词覆盖率</span>
                    <span className="font-medium">
                      {result.keywords_matched.length} / {result.keywords_matched.length + result.keywords_missing.length}
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-green-400 to-green-600 h-2 rounded-full transition-all duration-1000"
                      style={{
                        width: `${Math.round(
                          (result.keywords_matched.length /
                            (result.keywords_matched.length + result.keywords_missing.length || 1)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 生成定制简历按钮 */}
            <div className="flex justify-center pt-2">
              <Button
                onClick={generateResume}
                disabled={generating}
                size="lg"
                className="gap-2 px-10 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-base shadow-md"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    AI 正在生成定制简历，约需15秒...
                  </>
                ) : (
                  <>
                    <FileEdit className="h-5 w-5" />
                    生成定制简历
                  </>
                )}
              </Button>
            </div>

          </div>
        )}

        {/* ── 定制简历结果 ─────────────────────────────────── */}
        {customResume && (
          <div ref={customResumeRef} className="pb-12">
            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 border-t border-gray-200" />
              <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full">
                <FileEdit className="h-4 w-4 text-white" />
                <span className="text-white text-sm font-semibold">AI 定制简历</span>
              </div>
              <div className="flex-1 border-t border-gray-200" />
            </div>
            <CustomizedResume data={customResume} />
          </div>
        )}
      </main>
    </div>
  )
}

export default function MatchPage() {
  return (
    <Suspense>
      <MatchPageInner />
    </Suspense>
  )
}
