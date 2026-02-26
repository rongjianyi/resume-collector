import { anthropic, SYSTEM_PROMPT } from '@/lib/claude'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { messages, prefilledContext } = await req.json()

    // 若有预填数据上下文，注入到 system prompt，让 Claude 从一开始就知道哪些字段已有
    const system = prefilledContext
      ? `${SYSTEM_PROMPT}\n\n${prefilledContext}`
      : SYSTEM_PROMPT

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system,
      messages,
    })

    const content = response.content[0].type === 'text' ? response.content[0].text : ''

    // 提取JSON数据
    const jsonMatch = content.match(/<<<JSON>>>([\s\S]*?)<<<\/JSON>>>/)
    let profileData = null
    if (jsonMatch) {
      try {
        profileData = JSON.parse(jsonMatch[1].trim())
      } catch {
        // 解析失败时保持 null
      }
    }

    // 清理显示给用户的内容
    const displayContent = content.replace(/<<<JSON>>>[\s\S]*?<<<\/JSON>>>/g, '').trim()

    return NextResponse.json({ content: displayContent, profileData })
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json({ error: 'AI服务异常' }, { status: 500 })
  }
}
