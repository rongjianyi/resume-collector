'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Copy, Check, Sparkles, Info } from 'lucide-react'
import { toast } from 'sonner'

interface ResumeSection {
  title: string
  content: string
  changes: string[]
}

export interface CustomResumeData {
  optimization_summary: string
  sections: {
    personal_info: ResumeSection
    education: ResumeSection
    skills: ResumeSection
    internships: ResumeSection
    projects: ResumeSection
    self_evaluation: ResumeSection
  }
}

interface Props {
  data: CustomResumeData
}

const sectionStyles: Record<string, { border: string; badge: string; dot: string }> = {
  personal_info:  { border: 'border-l-blue-400',   badge: 'bg-blue-50 text-blue-700',   dot: 'bg-blue-400' },
  education:      { border: 'border-l-purple-400',  badge: 'bg-purple-50 text-purple-700', dot: 'bg-purple-400' },
  skills:         { border: 'border-l-green-400',   badge: 'bg-green-50 text-green-700',  dot: 'bg-green-400' },
  internships:    { border: 'border-l-orange-400',  badge: 'bg-orange-50 text-orange-700', dot: 'bg-orange-400' },
  projects:       { border: 'border-l-cyan-500',    badge: 'bg-cyan-50 text-cyan-700',    dot: 'bg-cyan-500' },
  self_evaluation:{ border: 'border-l-pink-400',    badge: 'bg-pink-50 text-pink-700',    dot: 'bg-pink-400' },
}

const sectionOrder = ['personal_info', 'education', 'skills', 'internships', 'projects', 'self_evaluation'] as const

function buildFullText(data: CustomResumeData): string {
  return sectionOrder
    .map((key) => {
      const sec = data.sections[key]
      return `【${sec.title}】\n${sec.content}`
    })
    .join('\n\n')
}

export default function CustomizedResume({ data }: Props) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildFullText(data))
      setCopied(true)
      toast.success('已复制全文到剪贴板')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('复制失败，请手动选中文本')
    }
  }

  return (
    <div className="space-y-4">
      {/* 顶部优化说明横幅 */}
      <div className="flex items-start gap-3 bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-xl px-5 py-4">
        <Sparkles className="h-5 w-5 text-purple-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-purple-800 mb-0.5">AI 优化思路</p>
          <p className="text-sm text-purple-700 leading-relaxed">{data.optimization_summary}</p>
        </div>
      </div>

      {/* 各模块 */}
      {sectionOrder.map((key) => {
        const sec = data.sections[key]
        const style = sectionStyles[key]
        const hasChanges = sec.changes.length > 0 && sec.changes[0] !== '内容保持不变'

        return (
          <Card key={key} className={`border-l-4 ${style.border} shadow-sm`}>
            <CardHeader className="pb-2 pt-4 px-5">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm font-semibold text-gray-800">{sec.title}</CardTitle>
                {hasChanges && (
                  <Badge className={`text-xs shrink-0 ${style.badge}`}>
                    {sec.changes.length} 处改动
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-4 space-y-3">
              {/* 优化后内容 */}
              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed bg-white rounded-lg border border-gray-100 p-3">
                {sec.content || '（暂无内容）'}
              </p>

              {/* 改动说明 */}
              {sec.changes.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs text-gray-400">
                    <Info className="h-3 w-3" />
                    <span>改动说明</span>
                  </div>
                  <ul className="space-y-1">
                    {sec.changes.map((change, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-gray-500">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 mt-1.5 ${
                          change === '内容保持不变' ? 'bg-gray-300' : style.dot
                        }`} />
                        <span className={change === '内容保持不变' ? 'text-gray-400' : ''}>{change}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}

      {/* 复制全文按钮 */}
      <div className="flex justify-center pt-2 pb-4">
        <Button
          onClick={handleCopy}
          size="lg"
          className={`gap-2 px-10 transition-all ${
            copied
              ? 'bg-green-600 hover:bg-green-600'
              : 'bg-gray-800 hover:bg-gray-900'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-5 w-5" />
              已复制！
            </>
          ) : (
            <>
              <Copy className="h-5 w-5" />
              复制全文
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
