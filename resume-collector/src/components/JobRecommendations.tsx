'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Loader2, BriefcaseBusiness, Sparkles, TrendingUp,
  AlertCircle, FileEdit, ChevronRight, RotateCcw,
} from 'lucide-react'
import { toast } from 'sonner'

// ── 类型 ─────────────────────────────────────────────────
interface JobRecommendation {
  job_title: string
  company_type: string
  match_score: number
  match_reasons: string[]
  gap_analysis: string
}

interface RecommendationData {
  analysis_summary: string
  recommended_jobs: JobRecommendation[]
}

interface Props {
  resumeText: string
  /** 点击「以此 JD 定制简历」时回调，参数为生成的 JD 文本 */
  onSelectJob?: (jdText: string) => void
}

// ── 评分配色 ─────────────────────────────────────────────
function getScoreStyle(score: number) {
  if (score >= 90) return {
    bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200',
    ring: 'ring-green-200', label: '极佳匹配',
  }
  if (score >= 80) return {
    bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200',
    ring: 'ring-blue-200', label: '高度匹配',
  }
  if (score >= 70) return {
    bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200',
    ring: 'ring-purple-200', label: '较好匹配',
  }
  return {
    bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200',
    ring: 'ring-amber-200', label: '基本匹配',
  }
}

// ── 单张岗位卡片 ─────────────────────────────────────────
function JobCard({
  job, index, onSelectJob,
}: {
  job: JobRecommendation
  index: number
  onSelectJob?: (jdText: string) => void
}) {
  const style = getScoreStyle(job.match_score)

  const handleSelect = () => {
    const jd = [
      `岗位名称：${job.job_title}`,
      `适合公司：${job.company_type}`,
      '',
      '岗位要求（基于AI分析）：',
      ...job.match_reasons.map((r) => `• ${r}`),
      '',
      `期望补充：${job.gap_analysis}`,
    ].join('\n')
    onSelectJob?.(jd)
    toast.success(`已填入「${job.job_title}」JD，可直接开始匹配分析`)
  }

  return (
    <Card className="flex flex-col shadow-sm hover:shadow-md transition-shadow border border-gray-100">
      <CardHeader className="pb-2 pt-4 px-5">
        {/* 排名 + 评分徽章 */}
        <div className="flex items-start justify-between gap-2 mb-1">
          <span className="text-xs text-gray-400 font-medium">推荐 #{index + 1}</span>
          <div className={`flex flex-col items-center rounded-xl px-3 py-1.5 border shrink-0 ring-1 ${style.bg} ${style.border} ${style.ring}`}>
            <span className={`text-2xl font-bold leading-none ${style.text}`}>{job.match_score}</span>
            <span className={`text-xs mt-0.5 font-semibold ${style.text}`}>{style.label}</span>
          </div>
        </div>
        <CardTitle className="text-base leading-snug pr-2">{job.job_title}</CardTitle>
        <p className="text-xs text-gray-500 mt-1 leading-relaxed">{job.company_type}</p>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col px-5 pb-4 pt-0 space-y-3">
        {/* 匹配优势 */}
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-green-700 mb-2">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>匹配优势</span>
          </div>
          <ul className="space-y-1.5">
            {job.match_reasons.map((r, j) => (
              <li key={j} className="flex items-start gap-2 text-xs text-gray-600 leading-relaxed">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0 mt-1.5" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 差距分析 */}
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-lg p-2.5 text-xs text-amber-700 leading-relaxed">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
          <span>{job.gap_analysis}</span>
        </div>

        {/* 以此 JD 定制简历按钮 */}
        <div className="mt-auto pt-1">
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-1.5 text-xs border-purple-200 text-purple-700 hover:bg-purple-50 hover:border-purple-300"
            onClick={handleSelect}
          >
            <FileEdit className="h-3.5 w-3.5" />
            以此 JD 匹配 / 定制简历
            <ChevronRight className="h-3.5 w-3.5 ml-auto" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// ── 主组件 ────────────────────────────────────────────────
export default function JobRecommendations({ resumeText, onSelectJob }: Props) {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<RecommendationData | null>(null)
  const [isMock, setIsMock] = useState(false)

  const fetchRecommendations = async () => {
    if (!resumeText.trim()) {
      toast.warning('请先填写简历内容')
      return
    }
    setLoading(true)
    setData(null)
    try {
      const res = await fetch('/api/recommend-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText }),
      })
      const json = await res.json()
      if (json.error) throw new Error(json.error)
      setData(json.result)
      setIsMock(json.is_mock ?? false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '推荐失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* ── 触发按钮（无结果时显示）── */}
      {!data && (
        <div className="flex justify-center">
          <Button
            onClick={fetchRecommendations}
            disabled={loading || !resumeText.trim()}
            size="lg"
            className="gap-2 px-10 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-base shadow-md"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                AI 正在分析简历，推荐岗位中...
              </>
            ) : (
              <>
                <BriefcaseBusiness className="h-5 w-5" />
                AI 智能推荐岗位
              </>
            )}
          </Button>
        </div>
      )}

      {/* ── 推荐结果 ── */}
      {data && (
        <div className="space-y-4">
          {/* 简历亮点摘要 */}
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl px-5 py-4">
            <Sparkles className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-amber-800 mb-0.5">简历亮点分析</p>
              <p className="text-sm text-amber-700 leading-relaxed">{data.analysis_summary}</p>
            </div>
            {isMock && (
              <Badge className="bg-amber-100 text-amber-600 text-xs border-amber-200 shrink-0">示例数据</Badge>
            )}
          </div>

          {/* 岗位推荐网格 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.recommended_jobs.map((job, i) => (
              <JobCard key={i} job={job} index={i} onSelectJob={onSelectJob} />
            ))}
          </div>

          {/* 重新推荐 */}
          <div className="flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setData(null); setIsMock(false) }}
              className="text-gray-400 hover:text-gray-600 gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重新推荐
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
