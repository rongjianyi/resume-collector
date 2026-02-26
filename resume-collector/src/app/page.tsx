'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MessageSquare, FileText, BarChart3, Upload, Loader2, Sparkles, TrendingUp } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { toast } from 'sonner'
import { Toaster } from '@/components/ui/sonner'

export default function HomePage() {
  const router = useRouter()
  const [parsing, setParsing] = useState(false)

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return

    setParsing(true)
    toast.info('正在解析简历，请稍候...')

    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/parse-resume', {
        method: 'POST',
        body: formData,
      })
      const result = await res.json()

      if (result.error) throw new Error(result.error)

      sessionStorage.setItem('parsedResume', JSON.stringify(result.data))
      toast.success('解析成功！请核对信息后继续')
      router.push('/review')
    } catch (err) {
      const msg = err instanceof Error ? err.message : '解析失败'
      toast.error(msg)
    } finally {
      setParsing(false)
    }
  }, [router])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
    },
    maxFiles: 1,
    disabled: parsing,
  })

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <Toaster position="top-center" />

      <header className="text-center pt-16 pb-8 px-4">
        <h1 className="text-4xl font-bold text-gray-900 mb-3">
          智能简历采集系统
        </h1>
        <p className="text-lg text-gray-500 max-w-xl mx-auto">
          告别繁琐填表，用对话完成简历 — 高校就业指导中心出品
        </p>
      </header>

      <main className="max-w-5xl mx-auto px-4 pb-16 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* AI对话采集 */}
        <Card
          className="group hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-blue-400"
          onClick={() => router.push('/collect')}
        >
          <CardHeader className="text-center pb-3">
            <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:bg-blue-200 transition-colors">
              <MessageSquare className="h-8 w-8 text-blue-600" />
            </div>
            <CardTitle className="text-xl">💬 AI对话采集</CardTitle>
            <CardDescription>与AI助手小C对话，轻松完成简历录入</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <ul className="text-sm text-gray-500 space-y-1 mb-4 text-left">
              <li>✓ 自然对话，无需填表</li>
              <li>✓ 支持语音输入</li>
              <li>✓ 智能提示，不遗漏信息</li>
            </ul>
            <Button className="w-full bg-blue-600 hover:bg-blue-700">
              开始对话采集
            </Button>
          </CardContent>
        </Card>

        {/* 上传简历解析 */}
        <Card className="border-2 hover:border-green-400 hover:shadow-lg transition-shadow">
          <CardHeader className="text-center pb-3">
            <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <FileText className="h-8 w-8 text-green-600" />
            </div>
            <CardTitle className="text-xl">📄 上传简历解析</CardTitle>
            <CardDescription>上传PDF或图片，AI自动提取信息</CardDescription>
          </CardHeader>
          <CardContent>
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors mb-3 ${
                isDragActive
                  ? 'border-green-400 bg-green-50'
                  : 'border-gray-200 hover:border-green-300 hover:bg-green-50'
              } ${parsing ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <input {...getInputProps()} />
              {parsing ? (
                <div className="flex flex-col items-center gap-2 text-green-600">
                  <Loader2 className="h-8 w-8 animate-spin" />
                  <p className="text-sm">解析中...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-gray-400">
                  <Upload className="h-8 w-8" />
                  <p className="text-sm">
                    {isDragActive ? '松开上传' : '拖拽或点击上传'}
                  </p>
                  <p className="text-xs">支持 PDF、JPG、PNG</p>
                </div>
              )}
            </div>
            <p className="text-xs text-gray-400 text-center">解析后可继续对话补充信息</p>
          </CardContent>
        </Card>

        {/* 管理后台 */}
        <Card
          className="group hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-purple-400"
          onClick={() => router.push('/admin')}
        >
          <CardHeader className="text-center pb-3">
            <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:bg-purple-200 transition-colors">
              <BarChart3 className="h-8 w-8 text-purple-600" />
            </div>
            <CardTitle className="text-xl">📊 管理后台</CardTitle>
            <CardDescription>查看、搜索、导出所有学生简历数据</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <ul className="text-sm text-gray-500 space-y-1 mb-4 text-left">
              <li>✓ 实时查看采集进度</li>
              <li>✓ 搜索筛选功能</li>
              <li>✓ 一键导出 CSV</li>
            </ul>
            <Button variant="outline" className="w-full border-purple-300 text-purple-700 hover:bg-purple-50">
              进入管理后台
            </Button>
          </CardContent>
        </Card>

        </div>{/* end grid */}

        {/* 岗位匹配分析 — 全宽横幅卡片 */}
        <Card
          className="group cursor-pointer border-2 hover:border-purple-400 hover:shadow-lg transition-all overflow-hidden"
          onClick={() => router.push('/match')}
        >
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-white font-bold text-lg">🎯 岗位匹配分析</h3>
                  <span className="bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full">NEW</span>
                </div>
                <p className="text-purple-100 text-sm mt-0.5">输入招聘链接或粘贴JD，AI秒出简历匹配分析报告</p>
              </div>
            </div>
            <div className="hidden md:flex items-center gap-6 text-white text-sm">
              <div className="text-center">
                <div className="font-bold text-xl">0-100</div>
                <div className="text-purple-200 text-xs">匹配评分</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-xl">多维</div>
                <div className="text-purple-200 text-xs">优劣分析</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-xl">精准</div>
                <div className="text-purple-200 text-xs">改进建议</div>
              </div>
              <Button className="bg-white text-purple-700 hover:bg-purple-50 font-semibold shrink-0">
                立即体验
              </Button>
            </div>
          </div>
        </Card>

        {/* AI 求职建议 — 全宽横幅卡片 */}
        <Card
          className="group cursor-pointer border-2 hover:border-teal-400 hover:shadow-lg transition-all overflow-hidden"
          onClick={() => router.push('/career-advice')}
        >
          <div className="bg-gradient-to-r from-teal-600 to-cyan-600 px-6 py-5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-white font-bold text-lg">📈 AI 求职建议</h3>
                <p className="text-teal-100 text-sm mt-0.5">一键生成专属求职规划：岗位方向 · 优势分析 · 行动清单</p>
              </div>
            </div>
            <div className="hidden md:flex items-center gap-6 text-white text-sm">
              <div className="text-center">
                <div className="font-bold text-xl">5-8</div>
                <div className="text-teal-200 text-xs">推荐方向</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-xl">月度</div>
                <div className="text-teal-200 text-xs">时间规划</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-xl">12条</div>
                <div className="text-teal-200 text-xs">行动清单</div>
              </div>
              <Button className="bg-white text-teal-700 hover:bg-teal-50 font-semibold shrink-0">
                立即生成
              </Button>
            </div>
          </div>
        </Card>

      </main>

      <footer className="text-center text-xs text-gray-400 pb-8">
        高校就业指导中心 · 数据安全加密存储 · 符合个人信息保护法
      </footer>
    </div>
  )
}
