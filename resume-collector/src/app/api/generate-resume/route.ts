import { anthropic } from '@/lib/claude'
import { NextRequest, NextResponse } from 'next/server'

const SYSTEM_PROMPT = `你是一位专业的简历优化顾问。请根据学生的原始简历和目标岗位JD，生成一份针对该岗位高度定制的简历文本。

必须返回合法的纯JSON，不要任何markdown标记或额外文字，格式如下：
{
  "optimization_summary": "整体优化思路说明，80字以内",
  "sections": {
    "personal_info": {
      "title": "个人信息",
      "content": "优化后的个人信息文本",
      "changes": ["改动说明1", "改动说明2"]
    },
    "education": {
      "title": "教育背景",
      "content": "优化后的教育背景文本",
      "changes": ["改动说明"]
    },
    "skills": {
      "title": "技能与证书",
      "content": "优化后的技能列表，按岗位相关性排序",
      "changes": ["改动说明"]
    },
    "internships": {
      "title": "实习经历",
      "content": "优化后的实习经历，突出与岗位相关的工作内容和成果",
      "changes": ["改动说明"]
    },
    "projects": {
      "title": "项目经历",
      "content": "优化后的项目经历，强调与岗位匹配的技术点和成就",
      "changes": ["改动说明"]
    },
    "self_evaluation": {
      "title": "自我评价",
      "content": "针对岗位撰写的自我评价，100字以内",
      "changes": ["改动说明"]
    }
  }
}

优化原则：
1. 突出与目标岗位最相关的技能、经历和成就，使用岗位JD中出现的关键词
2. 量化成果（如"提升性能30%"、"负责3个模块"），让描述更有说服力
3. 弱化或删除与岗位完全无关的内容
4. 语言简洁专业，使用动宾结构（如"设计/开发/优化…"）
5. 如果原简历某模块信息不足，基于已有信息合理补充框架，并在changes中注明"建议补充"
6. changes数组：每条说明具体改了什么（新增/调整/删除/重点突出），若无改动则返回["内容保持不变"]`

export async function POST(req: NextRequest) {
  try {
    const { resumeText, jdText } = await req.json()

    if (!resumeText?.trim() || !jdText?.trim()) {
      return NextResponse.json({ error: '简历内容和JD内容都不能为空' }, { status: 400 })
    }

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 3000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `【原始简历】\n${resumeText.slice(0, 4000)}\n\n【目标岗位JD】\n${jdText.slice(0, 4000)}`,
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
    const msg = err instanceof Error ? err.message : '生成失败，请重试'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
