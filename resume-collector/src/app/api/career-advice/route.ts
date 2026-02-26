import { anthropic } from '@/lib/claude'
import { NextRequest, NextResponse } from 'next/server'

const SYSTEM_PROMPT = `你是一位资深职业规划顾问，帮助应届生制定科学的求职策略。

【输出规则 — 必须严格遵守，否则输出无效】
- 只输出一个合法 JSON 对象，从 { 开始，到 } 结束，前后不要有任何其他文字
- 不要加 markdown 代码块（禁止使用 \`\`\`）
- 不要写 // 注释
- 数组最后一个元素后面不加逗号（禁止尾随逗号）
- difficulty 字段只能填 easy、medium、hard 三个英文值之一
- priority 字段只能填 high、medium、low 三个英文值之一

【输出格式】严格按照以下结构，不增删字段：

{
  "career_summary": "整体职业发展评估，80字以内",
  "job_directions": [
    {
      "direction": "岗位方向名称",
      "description": "方向简介，40字以内",
      "match_reasons": ["匹配原因1", "匹配原因2"],
      "typical_companies": ["代表公司1", "代表公司2", "代表公司3"],
      "salary_range": "如：15k-25k/月",
      "difficulty": "medium"
    }
  ],
  "strengths": [
    {
      "title": "优势标题，6字以内",
      "detail": "具体说明，50字以内"
    }
  ],
  "skills_to_develop": [
    {
      "skill": "技能名称",
      "reason": "为什么需要，30字以内",
      "how": "如何习得，40字以内",
      "priority": "high"
    }
  ],
  "timeline": [
    {
      "phase": "阶段名称",
      "period": "第1-2个月",
      "focus": "核心目标，20字以内",
      "actions": ["具体行动1", "具体行动2", "具体行动3"]
    }
  ],
  "action_items": [
    {
      "action": "具体可执行的行动",
      "category": "技能提升",
      "deadline": "2周内",
      "priority": "high"
    }
  ]
}

【数量要求】
- job_directions：5 到 8 项，难度分布合理（easy/medium/hard 均有）
- strengths：3 到 5 项，基于简历真实亮点
- skills_to_develop：3 到 5 项，priority 按重要程度降序排列
- timeline：3 到 4 个阶段，每个阶段 actions 包含 3 到 4 条
- action_items：8 到 12 条，category 从"技能提升/简历优化/网络拓展/证书考取"中选一个

【内容要求】所有内容基于候选人真实情况，具体有说服力，不泛泛而谈`

// ─────────────────────────────────────────────────────────
// 去除尾随逗号（JSON 不允许，但 AI 经常输出）
// ─────────────────────────────────────────────────────────
function stripTrailingCommas(s: string): string {
  return s.replace(/,(\s*[}\]])/g, '$1')
}

// ─────────────────────────────────────────────────────────
// 健壮 JSON 解析器
// 步骤：① 直接 parse  ② 剥 markdown fence  ③ 提取 {...}  ④ 提取 [...]
// 每步都先去尾逗号再 parse，任意成功即返回
// ─────────────────────────────────────────────────────────
function robustJsonParse(raw: string): unknown {
  const attempt = (s: string): unknown => JSON.parse(stripTrailingCommas(s))

  // ① 直接 parse
  try { return attempt(raw.trim()) } catch { /* 继续 */ }

  // ② 剥离 markdown 代码块
  const fenced = raw.trim()
    .replace(/^```(?:json)?\r?\n?/i, '')
    .replace(/\r?\n?```\s*$/i, '')
    .trim()
  try { return attempt(fenced) } catch { /* 继续 */ }

  // ③ 用正则提取第一个完整 {...} 对象
  const objMatch = fenced.match(/\{[\s\S]*\}/)
  if (objMatch) {
    try { return attempt(objMatch[0]) } catch { /* 继续 */ }
  }

  // ④ 用正则提取第一个完整 [...] 数组
  const arrMatch = fenced.match(/\[[\s\S]*\]/)
  if (arrMatch) {
    try { return attempt(arrMatch[0]) } catch { /* 继续 */ }
  }

  throw new Error('所有解析策略均失败')
}

// ─────────────────────────────────────────────────────────
// Route Handler
// ─────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const { resumeText } = await req.json()

    if (!resumeText?.trim()) {
      return NextResponse.json({ error: '简历内容不能为空' }, { status: 400 })
    }

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 8000,   // 求职建议内容多，3500 容易截断导致 JSON 不完整
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `请根据以下候选人简历，生成一份完整的求职建议报告（只输出JSON，不加任何其他文字）：\n\n${resumeText.slice(0, 4000)}`,
        },
      ],
    })

    const raw = response.content[0].type === 'text' ? response.content[0].text : ''

    // 打印原始响应，便于排查格式问题
    console.log('[career-advice] stop_reason:', response.stop_reason)
    console.log('[career-advice] 原始响应长度:', raw.length, '字符')
    console.log('[career-advice] 原始响应全文:\n', raw)

    if (!raw.trim()) {
      return NextResponse.json({ error: 'AI 未返回任何内容，请重试' }, { status: 500 })
    }

    if (response.stop_reason === 'max_tokens') {
      console.error('[career-advice] 警告：响应被 max_tokens 截断，JSON 可能不完整')
    }

    let result: unknown
    try {
      result = robustJsonParse(raw)
    } catch (parseErr) {
      console.error('[career-advice] JSON 解析失败，原始响应：\n', raw)
      const msg = parseErr instanceof Error ? parseErr.message : 'JSON 解析失败'
      return NextResponse.json(
        { error: `AI 返回内容格式异常，请点击重试。（${msg}）` },
        { status: 500 }
      )
    }

    return NextResponse.json({ result })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '服务异常，请稍后重试'
    console.error('[career-advice] 请求处理异常：', err)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
