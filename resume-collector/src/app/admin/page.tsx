'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Download, Search, RefreshCw, ArrowLeft, Sparkles } from 'lucide-react'
import Link from 'next/link'

interface Student {
  id: string
  created_at: string
  name: string | null
  school: string | null
  major: string | null
  degree: string | null
  graduation_year: string | null
  phone: string | null
  email: string | null
  job_intention: string | null
  expected_city: string | null
  completion_rate: number | null
  collection_method: string | null
}

export default function AdminPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [filtered, setFiltered] = useState<Student[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchStudents = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('students')
      .select('id, created_at, name, school, major, degree, graduation_year, phone, email, job_intention, expected_city, completion_rate, collection_method')
      .order('created_at', { ascending: false })

    if (!error && data) {
      setStudents(data)
      setFiltered(data)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchStudents()
  }, [])

  useEffect(() => {
    if (!search.trim()) {
      setFiltered(students)
      return
    }
    const q = search.toLowerCase()
    setFiltered(
      students.filter(
        (s) =>
          s.name?.toLowerCase().includes(q) ||
          s.school?.toLowerCase().includes(q) ||
          s.major?.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q)
      )
    )
  }, [search, students])

  const exportCSV = () => {
    const headers = ['姓名', '手机', '邮箱', '学校', '专业', '学历', '毕业年份', '求职意向', '期望城市', '完成度', '采集方式', '时间']
    const rows = filtered.map((s) => [
      s.name ?? '',
      s.phone ?? '',
      s.email ?? '',
      s.school ?? '',
      s.major ?? '',
      s.degree ?? '',
      s.graduation_year ?? '',
      s.job_intention ?? '',
      s.expected_city ?? '',
      `${s.completion_rate ?? 0}%`,
      s.collection_method ?? '',
      new Date(s.created_at).toLocaleString('zh-CN'),
    ])

    const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `学生简历数据_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const getCompletionColor = (rate: number | null) => {
    if (!rate) return 'bg-gray-100 text-gray-600'
    if (rate >= 80) return 'bg-green-100 text-green-700'
    if (rate >= 50) return 'bg-yellow-100 text-yellow-700'
    return 'bg-blue-100 text-blue-700'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b px-6 py-4 flex items-center gap-4">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            返回首页
          </Button>
        </Link>
        <h1 className="text-xl font-bold text-gray-900">简历管理后台</h1>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">

        {/* 统计卡片 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">总采集人数</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{students.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">完成度 ≥ 80%</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-green-600">
                {students.filter((s) => (s.completion_rate ?? 0) >= 80).length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">对话采集</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">
                {students.filter((s) => s.collection_method === 'chat').length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">平均完成度</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-orange-600">
                {students.length
                  ? Math.round(students.reduce((a, s) => a + (s.completion_rate ?? 0), 0) / students.length)
                  : 0}%
              </p>
            </CardContent>
          </Card>
        </div>

        {/* 搜索和操作栏 */}
        <div className="flex gap-3 items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="搜索姓名、学校、专业、邮箱..."
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button variant="outline" onClick={fetchStudents} disabled={loading} className="gap-2">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            刷新
          </Button>
          <Button onClick={exportCSV} disabled={filtered.length === 0} className="gap-2">
            <Download className="h-4 w-4" />
            导出 CSV ({filtered.length})
          </Button>
        </div>

        {/* 数据表格 */}
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {['姓名', '学校', '专业', '学历', '毕业年份', '求职意向', '完成度', '采集方式', '时间', '操作'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="text-center py-12 text-gray-400">
                      <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                      加载中...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-12 text-gray-400">
                      {search ? '未找到匹配记录' : '暂无数据，请先完成简历采集'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-medium">{s.name ?? '-'}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{s.school ?? '-'}</td>
                      <td className="px-4 py-3 text-gray-600">{s.major ?? '-'}</td>
                      <td className="px-4 py-3 text-gray-600">{s.degree ?? '-'}</td>
                      <td className="px-4 py-3 text-gray-600">{s.graduation_year ?? '-'}</td>
                      <td className="px-4 py-3 text-gray-600 max-w-32 truncate">{s.job_intention ?? '-'}</td>
                      <td className="px-4 py-3">
                        <Badge className={getCompletionColor(s.completion_rate)}>
                          {s.completion_rate ?? 0}%
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {s.collection_method === 'chat' ? '对话' : s.collection_method ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-gray-400 whitespace-nowrap text-xs">
                        {new Date(s.created_at).toLocaleString('zh-CN')}
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/match?studentId=${s.id}`}>
                          <Button size="sm" variant="outline" className="gap-1 h-7 text-xs text-purple-600 border-purple-200 hover:bg-purple-50 whitespace-nowrap">
                            <Sparkles className="h-3 w-3" />
                            匹配分析
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
