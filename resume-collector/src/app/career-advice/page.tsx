'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  ArrowLeft, Sparkles, Loader2, ChevronDown,
  TrendingUp, Wrench, CalendarDays, CheckSquare,
  Building2, Wallet, Zap, AlertCircle,
} from 'lucide-react'
import Link from 'next/link'
import { Toaster } from '@/components/ui/sonner'
import { toast } from 'sonner'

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

interface JobDirection {
  direction: string
  description: string
  match_reasons: string[]
  typical_companies: string[]
  salary_range: string
  difficulty: 'easy' | 'medium' | 'hard'
}

interface StrengthItem {
  title: string
  detail: string
}

interface SkillItem {
  skill: string
  reason: string
  how: string
  priority: 'high' | 'medium' | 'low'
}

interface TimelinePhase {
  phase: string
  period: string
  focus: string
  actions: string[]
}

interface ActionItem {
  action: string
  category: string
  deadline: string
  priority: 'high' | 'medium' | 'low'
}

interface CareerAdviceResult {
  career_summary: string
  job_directions: JobDirection[]
  strengths: StrengthItem[]
  skills_to_develop: SkillItem[]
  timeline: TimelinePhase[]
  action_items: ActionItem[]
}

// ── 工具函数 ─────────────────────────────────────────────
function formatResume(s: StudentRow): string {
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

// ── 配色映射 ──────────────────────────────────────────────
const difficultyMap = {
  easy:   { label: '较易入门', bg: 'bg-green-100', text: 'text-green-700' },
  medium: { label: '中等难度', bg: 'bg-blue-100',  text: 'text-blue-700'  },
  hard:   { label: '竞争激烈', bg: 'bg-red-100',   text: 'text-red-600'   },
}
const priorityMap = {
  high:   { dot: 'bg-red-500',    badge: 'bg-red-100 text-red-700',    label: '优先' },
  medium: { dot: 'bg-blue-500',   badge: 'bg-blue-100 text-blue-700',  label: '建议' },
  low:    { dot: 'bg-gray-400',   badge: 'bg-gray-100 text-gray-600',  label: '可选' },
}

// ── 子组件：岗位方向卡 ────────────────────────────────────
function DirectionCard({ job, index }: { job: JobDirection; index: number }) {
  const diff = difficultyMap[job.difficulty] ?? difficultyMap.medium
  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow">
      <CardHeader className="pb-2 pt-4 px-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-gray-400 mb-0.5">方向 {index + 1}</p>
            <CardTitle className="text-sm font-bold">{job.direction}</CardTitle>
          </div>
          <Badge className={`text-xs shrink-0 ${diff.bg} ${diff.text} border-0`}>{diff.label}</Badge>
        </div>
        <p className="text-xs text-gray-500 mt-1 leading-relaxed">{job.description}</p>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-3">
        {/* 匹配原因 */}
        <div className="space-y-1">
          {job.match_reasons.map((r, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-gray-600">
              <span className="w-1 h-1 rounded-full bg-indigo-400 shrink-0 mt-1.5" />
              <span>{r}</span>
            </div>
          ))}
        </div>
        {/* 代表公司 */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <Building2 className="h-3 w-3 text-gray-400 shrink-0" />
          {job.typical_companies.map((c, i) => (
            <span key={i} className="text-xs text-gray-500 bg-gray-100 rounded px-1.5 py-0.5">{c}</span>
          ))}
        </div>
        {/* 薪资 */}
        <div className="flex items-center gap-1.5 text-xs text-green-700 font-semibold">
          <Wallet className="h-3.5 w-3.5" />
          <span>{job.salary_range}</span>
        </div>
      </CardContent>
    </Card>
  )
}

// ── 子组件：时间线阶段 ────────────────────────────────────
const phaseColors = [
  { bg: 'bg-blue-600',   line: 'bg-blue-100',   card: 'bg-blue-50 border-blue-100' },
  { bg: 'bg-purple-600', line: 'bg-purple-100',  card: 'bg-purple-50 border-purple-100' },
  { bg: 'bg-orange-500', line: 'bg-orange-100',  card: 'bg-orange-50 border-orange-100' },
  { bg: 'bg-green-600',  line: 'bg-green-100',   card: 'bg-green-50 border-green-100' },
]

function TimelineItem({ phase, index, isLast }: { phase: TimelinePhase; index: number; isLast: boolean }) {
  const c = phaseColors[index % phaseColors.length]
  return (
    <div className="flex gap-4">
      {/* 左侧线 */}
      <div className="flex flex-col items-center">
        <div className={`w-9 h-9 rounded-full ${c.bg} flex items-center justify-center text-white text-sm font-bold shrink-0`}>
          {index + 1}
        </div>
        {!isLast && <div className={`w-0.5 flex-1 mt-2 ${c.line}`} />}
      </div>
      {/* 内容 */}
      <div className={`flex-1 rounded-xl border p-4 mb-4 ${c.card}`}>
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          <span className="font-bold text-sm text-gray-800">{phase.phase}</span>
          <Badge className="bg-white border text-gray-500 text-xs">{phase.period}</Badge>
          <span className="text-xs text-gray-500">{phase.focus}</span>
        </div>
        <ul className="space-y-1.5">
          {phase.actions.map((a, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
              <CheckSquare className="h-4 w-4 text-gray-400 shrink-0 mt-0.5" />
              <span>{a}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

// ── 主页面 ────────────────────────────────────────────────
export default function CareerAdvicePage() {
  const [students, setStudents] = useState<StudentRow[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [resumeText, setResumeText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<CareerAdviceResult | null>(null)
  const resultRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    supabase
      .from('students')
      .select('id,name,school,major,degree,graduation_year,gpa,skills,awards,internships,projects,job_intention,expected_city')
      .order('created_at', { ascending: false })
      .then(({ data }) => { if (data) setStudents(data as StudentRow[]) })
  }, [])

  useEffect(() => {
    if (!selectedId) return
    const s = students.find((s) => s.id === selectedId)
    if (s) setResumeText(formatResume(s))
  }, [selectedId, students])

  const generate = async () => {
    if (!resumeText.trim()) { toast.warning('请先填写或选择学生简历'); return }
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/career-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setResult(data.result)
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '生成失败，请重试')
    } finally {
      setLoading(false)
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
            <TrendingUp className="h-5 w-5 text-teal-600" />
            <span className="font-semibold text-gray-800">AI 求职建议</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">

        {/* 输入区 */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">选择学生简历</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {students.length > 0 && (
              <div className="relative max-w-sm">
                <select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full h-9 pl-3 pr-8 border rounded-md text-sm bg-white appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-300"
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
                  ? '暂无已采集学生，请直接粘贴简历文本...\n\n示例格式：\n姓名：张三\n学校：北京大学 | 计算机科学 | 本科 | 2025届\n技能：Python、React、数据分析\n实习：某公司 | 数据分析实习 | 2024.07-09\n...'
                  : '选择学生后自动填充，也可直接粘贴或修改...'
              }
              rows={8}
              className="text-sm resize-none font-mono leading-relaxed"
            />
          </CardContent>
        </Card>

        {/* 生成按钮 */}
        <div className="flex justify-center">
          <Button
            onClick={generate}
            disabled={loading || !resumeText.trim()}
            size="lg"
            className="gap-2 px-12 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-base shadow-md"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                AI 正在生成求职建议报告，约需15秒...
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                生成求职建议报告
              </>
            )}
          </Button>
        </div>

        {/* ── 报告结果 ─────────────────────────────────────── */}
        {result && (
          <div ref={resultRef} className="space-y-6 pb-12">

            {/* 总体评估横幅 */}
            <div className="rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-gradient-to-r from-teal-600 to-cyan-600 px-6 py-5">
                <div className="flex items-center gap-3 mb-2">
                  <Sparkles className="h-6 w-6 text-white/80" />
                  <h2 className="text-white font-bold text-lg">职业发展综合评估</h2>
                </div>
                <p className="text-teal-50 text-base leading-relaxed">{result.career_summary}</p>
              </div>
              {/* 快速导览 */}
              <div className="bg-white border border-t-0 border-gray-100 px-6 py-3 flex flex-wrap gap-6 text-sm">
                <div className="flex items-center gap-1.5 text-gray-600">
                  <span className="text-teal-600 font-bold text-lg">{result.job_directions.length}</span>
                  <span>推荐方向</span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-600">
                  <span className="text-green-600 font-bold text-lg">{result.strengths.length}</span>
                  <span>核心优势</span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-600">
                  <span className="text-orange-500 font-bold text-lg">{result.skills_to_develop.length}</span>
                  <span>待提升技能</span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-600">
                  <span className="text-blue-600 font-bold text-lg">{result.action_items.length}</span>
                  <span>行动清单</span>
                </div>
              </div>
            </div>

            {/* ① 推荐岗位方向 */}
            <section>
              <SectionTitle icon={<TrendingUp className="h-5 w-5 text-indigo-600" />} title="推荐岗位方向" count={result.job_directions.length} />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {result.job_directions.map((job, i) => (
                  <DirectionCard key={i} job={job} index={i} />
                ))}
              </div>
            </section>

            {/* ② 求职优势 + ③ 待提升技能 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* 求职优势 */}
              <section>
                <SectionTitle icon={<Zap className="h-5 w-5 text-green-600" />} title="求职优势" count={result.strengths.length} />
                <div className="space-y-3">
                  {result.strengths.map((s, i) => (
                    <div key={i} className="flex gap-3 p-4 rounded-xl bg-green-50 border border-green-100">
                      <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center text-white text-xs font-bold shrink-0 mt-0.5">
                        {i + 1}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-green-800">{s.title}</p>
                        <p className="text-xs text-green-700 mt-0.5 leading-relaxed">{s.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 待提升技能 */}
              <section>
                <SectionTitle icon={<Wrench className="h-5 w-5 text-orange-500" />} title="待提升技能" count={result.skills_to_develop.length} />
                <div className="space-y-3">
                  {result.skills_to_develop.map((sk, i) => {
                    const p = priorityMap[sk.priority] ?? priorityMap.medium
                    return (
                      <div key={i} className="p-4 rounded-xl bg-white border border-gray-100 shadow-sm">
                        <div className="flex items-center gap-2 mb-2">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${p.dot}`} />
                          <span className="text-sm font-semibold text-gray-800">{sk.skill}</span>
                          <Badge className={`text-xs ml-auto border-0 ${p.badge}`}>{p.label}</Badge>
                        </div>
                        <div className="space-y-1 pl-4">
                          <p className="text-xs text-gray-500 flex items-start gap-1.5">
                            <AlertCircle className="h-3 w-3 shrink-0 mt-0.5 text-amber-400" />
                            {sk.reason}
                          </p>
                          <p className="text-xs text-blue-600 flex items-start gap-1.5">
                            <span className="shrink-0">→</span>{sk.how}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            </div>

            {/* ④ 求职时间规划 */}
            <section>
              <SectionTitle icon={<CalendarDays className="h-5 w-5 text-purple-600" />} title="求职时间规划" count={result.timeline.length} unit="阶段" />
              <div>
                {result.timeline.map((phase, i) => (
                  <TimelineItem key={i} phase={phase} index={i} isLast={i === result.timeline.length - 1} />
                ))}
              </div>
            </section>

            {/* ⑤ 个性化行动清单 */}
            <section>
              <SectionTitle icon={<CheckSquare className="h-5 w-5 text-blue-600" />} title="个性化行动清单" count={result.action_items.length} unit="条" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {result.action_items.map((item, i) => {
                  const p = priorityMap[item.priority] ?? priorityMap.medium
                  return (
                    <div key={i} className="flex gap-3 p-4 rounded-xl bg-white border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${
                        item.priority === 'high' ? 'bg-red-500' : item.priority === 'medium' ? 'bg-blue-500' : 'bg-gray-400'
                      }`}>
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-800 leading-relaxed">{item.action}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          <span className="text-xs text-gray-400 bg-gray-50 border rounded px-1.5 py-0.5">{item.category}</span>
                          <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${p.badge}`}>{p.label}</span>
                          <span className="text-xs text-gray-400 ml-auto">{item.deadline}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>

          </div>
        )}
      </main>
    </div>
  )
}

// ── 通用章节标题 ─────────────────────────────────────────
function SectionTitle({
  icon, title, count, unit = '项',
}: {
  icon: React.ReactNode
  title: string
  count: number
  unit?: string
}) {
  return (
    <div className="flex items-center gap-2 mb-3">
      {icon}
      <h3 className="text-base font-bold text-gray-800">{title}</h3>
      <Badge className="bg-gray-100 text-gray-500 text-xs border-0 ml-1">{count} {unit}</Badge>
    </div>
  )
}
