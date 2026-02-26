'use client'

import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { CheckCircle2, Circle } from 'lucide-react'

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
  internships?: unknown[]
  projects?: unknown[]
  awards?: string[]
  job_intention?: string | null
  expected_city?: string | null
  completion_rate?: number
}

interface ProgressBarProps {
  completionRate: number
  profileData?: ProfileData | null
}

const fields = [
  { key: 'name', label: '姓名' },
  { key: 'phone', label: '手机' },
  { key: 'email', label: '邮箱' },
  { key: 'school', label: '学校' },
  { key: 'major', label: '专业' },
  { key: 'degree', label: '学历' },
  { key: 'graduation_year', label: '毕业年份' },
  { key: 'skills', label: '技能' },
  { key: 'internships', label: '实习经历' },
  { key: 'job_intention', label: '求职意向' },
]

export default function ProgressBar({ completionRate, profileData }: ProgressBarProps) {
  const getColor = (rate: number) => {
    if (rate >= 80) return 'text-green-600'
    if (rate >= 50) return 'text-yellow-600'
    return 'text-blue-600'
  }

  const isFieldDone = (key: string) => {
    if (!profileData) return false
    const val = profileData[key as keyof ProfileData]
    if (Array.isArray(val)) return val.length > 0
    return val !== null && val !== undefined && val !== ''
  }

  return (
    <div className="bg-white border-b px-4 py-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700">简历完成度</span>
        <span className={`text-sm font-bold ${getColor(completionRate)}`}>
          {completionRate}%
        </span>
      </div>
      <Progress value={completionRate} className="h-2" />
      <div className="flex flex-wrap gap-1.5 pt-1">
        {fields.map(({ key, label }) => {
          const done = isFieldDone(key)
          return (
            <Badge
              key={key}
              variant={done ? 'default' : 'outline'}
              className={`text-xs gap-1 ${done ? 'bg-green-100 text-green-700 border-green-300' : 'text-gray-400'}`}
            >
              {done ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <Circle className="h-3 w-3" />
              )}
              {label}
            </Badge>
          )
        })}
      </div>
    </div>
  )
}
