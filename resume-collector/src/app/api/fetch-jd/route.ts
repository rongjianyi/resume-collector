import { NextRequest, NextResponse } from 'next/server'
import { anthropic } from '@/lib/claude'

/** 将 HTML 转为纯文本 */
function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s{2,}/g, ' ')
    .trim()
}

/**
 * 用 Claude Haiku 从原始网页文本中提炼出干净的 JD 内容。
 * 返回 null 表示原文中没有识别到招聘信息。
 */
async function extractJdWithClaude(rawText: string): Promise<string | null> {
  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 700,
    messages: [
      {
        role: 'user',
        content: `你是一个专业的招聘信息提取工具。以下是从招聘网页抓取的原始文本，混有大量导航栏、页脚、广告、推荐职位、用户评论等无关内容。

请从中精准提取招聘岗位信息，输出结构清晰的纯文本，严格控制在800字以内。

【提取内容】
- 职位名称
- 薪资待遇 / 工作地点（如有）
- 岗位职责 / 工作内容
- 任职要求 / 职位要求
- 公司简介（如有，50字以内）

【必须过滤】导航栏、页脚链接、广告、其他推荐职位、用户评论、登录/注册提示、Cookie 声明、版权信息等一切与本岗位无关的内容。

【特殊情况】如果原始文本中完全找不到招聘岗位信息（如页面为登录墙、404、纯广告），请只输出一行：__NO_JD__

【原始文本】
${rawText}`,
      },
    ],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text.trim() : ''
  if (!text || text === '__NO_JD__') return null
  return text
}

export async function POST(req: NextRequest) {
  const { url } = await req.json()

  if (!url || !/^https?:\/\//i.test(url)) {
    return NextResponse.json({ error: '请输入有效的链接（以 http 开头）' }, { status: 400 })
  }

  // ── Step 1：抓取网页 ──────────────────────────────────
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)

  let rawText: string
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
      },
    })
    clearTimeout(timer)

    if (!res.ok) {
      return NextResponse.json({
        success: false,
        error: `该网站返回 ${res.status}，请手动粘贴 JD 文本`,
      })
    }

    const html = await res.text()
    rawText = htmlToText(html).slice(0, 12000) // 送给 Claude 前截断，避免超出上下文
  } catch (err: unknown) {
    clearTimeout(timer)
    const isTimeout = err instanceof Error && err.name === 'AbortError'
    return NextResponse.json({
      success: false,
      error: isTimeout
        ? '请求超时（12s），请手动粘贴 JD 文本'
        : '无法访问该链接，请手动粘贴 JD 文本',
    })
  }

  if (rawText.length < 200) {
    return NextResponse.json({
      success: false,
      error:
        '该网站内容由 JavaScript 动态渲染（如 Boss直聘、LinkedIn），无法直接抓取，请手动复制 JD 粘贴到下方文本框',
    })
  }

  // ── Step 2：Claude 智能提炼 ──────────────────────────
  try {
    const cleanedText = await extractJdWithClaude(rawText)

    if (!cleanedText) {
      return NextResponse.json({
        success: false,
        error: '页面中未识别到招聘岗位信息（可能需要登录或为动态页面），请手动粘贴 JD 文本',
      })
    }

    return NextResponse.json({ success: true, text: cleanedText })
  } catch {
    // Claude 调用失败时降级返回原始文本（截断到合理长度）
    const fallback = rawText.slice(0, 2000)
    return NextResponse.json({
      success: true,
      text: fallback,
      warning: 'AI提炼失败，已返回原始文本，建议手动检查和编辑',
    })
  }
}
