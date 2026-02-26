'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  X,
  User,
  GraduationCap,
  Briefcase,
  Code2,
  Target,
  Trophy,
} from 'lucide-react'
import { Toaster } from '@/components/ui/sonner'
import { toast } from 'sonner'

// ── 数据结构 ──────────────────────────────────────────────
interface Internship {
  company: string
  role: string
  duration: string
  description: string
}

interface Project {
  name: string
  tech: string
  description: string
}

interface ReviewData {
  name: string
  phone: string
  email: string
  school: string
  major: string
  degree: string
  graduation_year: string
  gpa: string
  skills: string[]
  awards: string[]
  internships: Internship[]
  projects: Project[]
  job_intention: string
  expected_city: string
}

const EMPTY: ReviewData = {
  name: '', phone: '', email: '',
  school: '', major: '', degree: '', graduation_year: '', gpa: '',
  skills: [], awards: [],
  internships: [], projects: [],
  job_intention: '', expected_city: '',
}

// ── 标签输入组件 ──────────────────────────────────────────
function TagInput({
  tags,
  onChange,
  placeholder,
}: {
  tags: string[]
  onChange: (tags: string[]) => void
  placeholder?: string
}) {
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const add = () => {
    const val = draft.trim()
    if (val && !tags.includes(val)) onChange([...tags, val])
    setDraft('')
  }

  const remove = (i: number) => onChange(tags.filter((_, idx) => idx !== i))

  return (
    <div
      className="flex flex-wrap gap-1.5 p-2 border rounded-md min-h-[42px] cursor-text bg-white"
      onClick={() => inputRef.current?.focus()}
    >
      {tags.map((t, i) => (
        <Badge key={i} variant="secondary" className="gap-1 text-sm pr-1">
          {t}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); remove(i) }}
            className="hover:text-red-500 ml-0.5"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() }
          if (e.key === 'Backspace' && !draft && tags.length) remove(tags.length - 1)
        }}
        onBlur={add}
        placeholder={tags.length === 0 ? placeholder : ''}
        className="flex-1 min-w-[120px] outline-none text-sm bg-transparent"
      />
    </div>
  )
}

// ── 分节标题 ──────────────────────────────────────────────
function SectionTitle({ icon, title, desc }: { icon: React.ReactNode; title: string; desc?: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
        {icon}
      </div>
      <div>
        <h2 className="font-semibold text-gray-800">{title}</h2>
        {desc && <p className="text-xs text-gray-400">{desc}</p>}
      </div>
    </div>
  )
}

// ── 主页面 ────────────────────────────────────────────────
export default function ReviewPage() {
  const router = useRouter()
  const [data, setData] = useState<ReviewData>(EMPTY)
  const [ready, setReady] = useState(false)

  // 从 sessionStorage 加载解析结果
  useEffect(() => {
    const raw = sessionStorage.getItem('parsedResume')
    if (!raw) {
      router.replace('/')
      return
    }
    try {
      const parsed = JSON.parse(raw)
      setData({
        name:            parsed.name            ?? '',
        phone:           parsed.phone           ?? '',
        email:           parsed.email           ?? '',
        school:          parsed.school          ?? '',
        major:           parsed.major           ?? '',
        degree:          parsed.degree          ?? '',
        graduation_year: parsed.graduation_year ?? '',
        gpa:             parsed.gpa             ?? '',
        skills:          Array.isArray(parsed.skills)      ? parsed.skills      : [],
        awards:          Array.isArray(parsed.awards)      ? parsed.awards      : [],
        internships:     Array.isArray(parsed.internships) ? parsed.internships.map((i: Partial<Internship>) => ({
          company:     i.company     ?? '',
          role:        i.role        ?? '',
          duration:    i.duration    ?? '',
          description: i.description ?? '',
        })) : [],
        projects: Array.isArray(parsed.projects) ? parsed.projects.map((p: Partial<Project>) => ({
          name:        p.name        ?? '',
          tech:        p.tech        ?? '',
          description: p.description ?? '',
        })) : [],
        job_intention:  parsed.job_intention  ?? '',
        expected_city:  parsed.expected_city  ?? '',
      })
    } catch {
      toast.error('数据读取失败，请重新上传')
      router.replace('/')
      return
    }
    setReady(true)
  }, [router])

  // ── 字段更新助手 ──────────────────────────────────────
  const set = <K extends keyof ReviewData>(key: K, value: ReviewData[K]) =>
    setData((prev) => ({ ...prev, [key]: value }))

  const setInternship = (i: number, key: keyof Internship, value: string) =>
    setData((prev) => {
      const arr = [...prev.internships]
      arr[i] = { ...arr[i], [key]: value }
      return { ...prev, internships: arr }
    })

  const addInternship = () =>
    setData((prev) => ({
      ...prev,
      internships: [...prev.internships, { company: '', role: '', duration: '', description: '' }],
    }))

  const removeInternship = (i: number) =>
    setData((prev) => ({ ...prev, internships: prev.internships.filter((_, idx) => idx !== i) }))

  const setProject = (i: number, key: keyof Project, value: string) =>
    setData((prev) => {
      const arr = [...prev.projects]
      arr[i] = { ...arr[i], [key]: value }
      return { ...prev, projects: arr }
    })

  const addProject = () =>
    setData((prev) => ({
      ...prev,
      projects: [...prev.projects, { name: '', tech: '', description: '' }],
    }))

  const removeProject = (i: number) =>
    setData((prev) => ({ ...prev, projects: prev.projects.filter((_, idx) => idx !== i) }))

  // ── 确认并继续 ────────────────────────────────────────
  const handleConfirm = () => {
    if (!data.name.trim()) {
      toast.warning('请至少填写姓名后再继续')
      return
    }
    sessionStorage.setItem('confirmedResume', JSON.stringify(data))
    sessionStorage.removeItem('parsedResume')
    router.push('/collect')
  }

  if (!ready) return null

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-center" />

      {/* 顶栏 */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => router.replace('/')}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            重新上传
          </button>
          <span className="text-sm font-medium text-gray-700">核对简历信息</span>
          <Button size="sm" onClick={handleConfirm} className="gap-1.5 bg-blue-600 hover:bg-blue-700">
            确认并开始
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">

        {/* 提示横幅 */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-700">
          以下信息由 AI 从简历中自动提取，请逐项核对并修正错误或补充遗漏，确认后小C将从未填写的部分继续引导。
        </div>

        {/* ①基本信息 */}
        <Card>
          <CardHeader className="pb-3">
            <SectionTitle icon={<User className="h-5 w-5" />} title="基本信息" />
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {([
              ['name',  '姓名 *',  'text'],
              ['phone', '手机号',  'tel'],
              ['email', '邮箱',    'email'],
            ] as [keyof ReviewData, string, string][]).map(([key, label, type]) => (
              <div key={key} className={key === 'email' ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                <Input
                  type={type}
                  value={data[key] as string}
                  onChange={(e) => set(key, e.target.value)}
                  placeholder={`请输入${label.replace(' *', '')}`}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* ②教育背景 */}
        <Card>
          <CardHeader className="pb-3">
            <SectionTitle icon={<GraduationCap className="h-5 w-5" />} title="教育背景" />
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {([
              ['school',          '学校名称',   'sm:col-span-2'],
              ['major',           '专业',        ''],
              ['degree',          '学历',        ''],
              ['graduation_year', '毕业年份',    ''],
              ['gpa',             'GPA / 成绩',  ''],
            ] as [keyof ReviewData, string, string][]).map(([key, label, span]) => (
              <div key={key} className={span}>
                <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                <Input
                  value={data[key] as string}
                  onChange={(e) => set(key, e.target.value)}
                  placeholder={`请输入${label}`}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* ③技能 & 获奖 */}
        <Card>
          <CardHeader className="pb-3">
            <SectionTitle
              icon={<Code2 className="h-5 w-5" />}
              title="技能 & 获奖"
              desc="输入后按 Enter 或逗号添加标签，点击标签上的 × 删除"
            />
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">
                <Trophy className="inline h-3.5 w-3.5 mr-1 text-yellow-500" />
                技能 / 证书
              </label>
              <TagInput
                tags={data.skills}
                onChange={(v) => set('skills', v)}
                placeholder="如：Python、Java、CET-6、驾照C1…"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">
                <Trophy className="inline h-3.5 w-3.5 mr-1 text-yellow-500" />
                获奖 / 荣誉
              </label>
              <TagInput
                tags={data.awards}
                onChange={(v) => set('awards', v)}
                placeholder="如：国家励志奖学金、ACM 二等奖…"
              />
            </div>
          </CardContent>
        </Card>

        {/* ④实习经历 */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <SectionTitle icon={<Briefcase className="h-5 w-5" />} title="实习经历" />
              <Button variant="outline" size="sm" onClick={addInternship} className="gap-1 h-8 text-xs">
                <Plus className="h-3.5 w-3.5" /> 添加
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.internships.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">暂无实习经历，可点击「添加」手动录入</p>
            ) : (
              data.internships.map((item, i) => (
                <div key={i} className="border rounded-lg p-3 space-y-2 bg-gray-50 relative">
                  <button
                    onClick={() => removeInternship(i)}
                    className="absolute top-2.5 right-2.5 text-gray-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <div className="grid grid-cols-2 gap-2 pr-6">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">公司名称</label>
                      <Input
                        value={item.company}
                        onChange={(e) => setInternship(i, 'company', e.target.value)}
                        placeholder="如：字节跳动"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">岗位</label>
                      <Input
                        value={item.role}
                        onChange={(e) => setInternship(i, 'role', e.target.value)}
                        placeholder="如：后端开发实习"
                        className="h-8 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">时间段</label>
                    <Input
                      value={item.duration}
                      onChange={(e) => setInternship(i, 'duration', e.target.value)}
                      placeholder="如：2024.07 - 2024.09"
                      className="h-8 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">工作描述</label>
                    <Textarea
                      value={item.description}
                      onChange={(e) => setInternship(i, 'description', e.target.value)}
                      placeholder="负责什么，用了什么技术，取得了什么成果…"
                      rows={3}
                      className="text-sm resize-none"
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* ⑤项目经历 */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <SectionTitle icon={<Code2 className="h-5 w-5" />} title="项目经历" />
              <Button variant="outline" size="sm" onClick={addProject} className="gap-1 h-8 text-xs">
                <Plus className="h-3.5 w-3.5" /> 添加
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.projects.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">暂无项目经历，可点击「添加」手动录入</p>
            ) : (
              data.projects.map((item, i) => (
                <div key={i} className="border rounded-lg p-3 space-y-2 bg-gray-50 relative">
                  <button
                    onClick={() => removeProject(i)}
                    className="absolute top-2.5 right-2.5 text-gray-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <div className="pr-6">
                    <label className="block text-xs text-gray-500 mb-1">项目名称</label>
                    <Input
                      value={item.name}
                      onChange={(e) => setProject(i, 'name', e.target.value)}
                      placeholder="如：校园二手交易平台"
                      className="h-8 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">技术栈</label>
                    <Input
                      value={item.tech}
                      onChange={(e) => setProject(i, 'tech', e.target.value)}
                      placeholder="如：React + Node.js + MySQL"
                      className="h-8 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">项目描述</label>
                    <Textarea
                      value={item.description}
                      onChange={(e) => setProject(i, 'description', e.target.value)}
                      placeholder="项目背景、你负责的部分、主要成果…"
                      rows={3}
                      className="text-sm resize-none"
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* ⑥求职意向 */}
        <Card>
          <CardHeader className="pb-3">
            <SectionTitle icon={<Target className="h-5 w-5" />} title="求职意向" />
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">意向岗位</label>
              <Input
                value={data.job_intention}
                onChange={(e) => set('job_intention', e.target.value)}
                placeholder="如：前端开发工程师"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">期望城市</label>
              <Input
                value={data.expected_city}
                onChange={(e) => set('expected_city', e.target.value)}
                placeholder="如：北京、上海"
              />
            </div>
          </CardContent>
        </Card>

        {/* 底部按钮 */}
        <div className="flex gap-3 pb-8">
          <Button variant="outline" className="flex-1" onClick={() => router.replace('/')}>
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            重新上传
          </Button>
          <Button className="flex-2 flex-1 bg-blue-600 hover:bg-blue-700 gap-1.5" onClick={handleConfirm}>
            确认信息，开始补充
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

      </main>
    </div>
  )
}
