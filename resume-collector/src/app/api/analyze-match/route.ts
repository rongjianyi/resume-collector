import { anthropic } from '@/lib/claude'
import { NextRequest, NextResponse } from 'next/server'

const SYSTEM_PROMPT = `你是资深HR顾问和职业规划专家。请精准分析候选人简历与招聘岗位的匹配情况。

必须返回合法的纯JSON，不要任何markdown标记或额外文字，格式如下：
{
  "score": 0到100的整数（综合匹配分）,
  "summary": "一句话总结，40字以内，客观直接",
  "strengths": [
    {"title": "优势标题，8字以内", "detail": "具体说明，50字以内"}
  ],
  "gaps": [
    {"title": "差距标题，8字以内", "detail": "具体说明，50字以内", "severity": "high或medium或low"}
  ],
  "suggestions": [
    {"category": "改进类别，如：技能提升/项目补充/证书考取", "action": "具体可执行的行动，60字以内", "priority": "high或medium或low"}
  ],
  "keywords_matched": ["简历中已具备的岗位关键词，最多12个"],
  "keywords_missing": ["岗位要求但简历缺失的关键词，最多12个"]
}

评分维度（供参考）：技术技能匹配35%、项目/实习经验30%、教育背景15%、求职意向吻合度20%
要求：strengths至少2条，gaps至少2条，suggestions至少3条，关键词各至少3个`

export async function POST(req: NextRequest) {
  try {
    const { resumeText, jdText } = await req.json()

    if (!resumeText?.trim() || !jdText?.trim()) {
      return NextResponse.json({ error: '简历内容和JD内容都不能为空' }, { status: 400 })
    }

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `【候选人简历】\n${resumeText.slice(0, 4000)}\n\n【招聘岗位JD】\n${jdText.slice(0, 4000)}`,
        },
      ],
    })

    const raw = response.content[0].type === 'text' ? response.content[0].text : ''

    let result
    try {
      const cleaned = raw.replace(/^```json\s*|\s*```$/g, '').trim()
      result = JSON.parse(cleaned)
    } catch {
      const match = raw.match(/\{[\s\S]*\}/)
      if (!match) throw new Error('AI返回格式异常，请重试')
      result = JSON.parse(match[0])
    }

    return NextResponse.json({ result })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '分析失败，请重试'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
