import { anthropic } from '@/lib/claude'
import { NextRequest, NextResponse } from 'next/server'

const SYSTEM_PROMPT = `你是一位资深猎头兼职业规划师，拥有15年行业经验。请根据候选人简历分析其核心竞争力，推荐3个最匹配的岗位方向。

必须返回合法的纯JSON，不要任何markdown标记或额外文字，格式如下：
{
  "analysis_summary": "对候选人简历亮点的简短总结，50字以内",
  "recommended_jobs": [
    {
      "job_title": "具体岗位名称",
      "company_type": "适合的公司类型或行业赛道",
      "match_score": 88,
      "match_reasons": ["具体匹配点1", "具体匹配点2", "具体匹配点3"],
      "gap_analysis": "最关键的1-2个差距，简洁具体"
    }
  ]
}

推荐原则：
- 基于候选人真实技能和经历评估，不虚构能力
- 三个岗位要多元化，覆盖不同职能或行业方向
- match_score = 当前能力与岗位标准匹配的百分比（0-100）
- match_reasons至少3条，要具体说明为什么推荐，不要泛泛而谈
- gap_analysis切实可行，指出最关键的1-2个差距`

// 汽车行业背景 Mock 数据（API 失败时兜底）
const MOCK_DATA = {
  analysis_summary: '候选人具备扎实的数据分析能力与汽车行业背景，兼顾量化思维与业务洞察，适合数据驱动型岗位。',
  recommended_jobs: [
    {
      job_title: '商业数据分析师',
      company_type: '整车厂 / 新能源车企（如蔚来、比亚迪、理想）',
      match_score: 92,
      match_reasons: [
        'Python/SQL数据处理能力契合分析岗核心技能要求',
        '汽车行业背景有助于快速理解销售、供应链等业务数据含义',
        '有完整数据项目经验，能从数据中提炼可执行的业务洞察',
      ],
      gap_analysis: '建议补充Tableau/PowerBI可视化工具经验，以及汽车行业销售漏斗KPI体系的实践知识',
    },
    {
      job_title: '客户情报专员（Customer Intelligence）',
      company_type: '汽车咨询公司 / 市场研究机构 / 出行科技平台',
      match_score: 84,
      match_reasons: [
        '用户行为数据分析能力强，擅长从数据中提炼客户洞察',
        '具备跨职能沟通能力，能将分析结论有效传达给业务和产品团队',
        '对竞争格局有深入了解，能产出有价值的市场情报报告',
      ],
      gap_analysis: '需加强定性研究方法经验（用户访谈、焦点小组），以及CRM系统实操和客户旅程地图绘制能力',
    },
    {
      job_title: '企业财务与资本运作分析师',
      company_type: '汽车行业PE/VC / 上市车企战略投资部',
      match_score: 76,
      match_reasons: [
        '具备财务建模和定量分析基础，适合从事行业研究和投资分析',
        '对汽车产业链上下游有系统性认知，具备独特的行业研究价值',
        '逻辑严密，能撰写具有深度的行业分析与投资备忘录',
      ],
      gap_analysis: '需系统学习财务报表分析、DCF及可比公司估值模型，建议备考CFA Level 1提升专业背书',
    },
  ],
}

export async function POST(req: NextRequest) {
  try {
    const { resumeText } = await req.json()

    if (!resumeText?.trim()) {
      return NextResponse.json({ error: '简历内容不能为空' }, { status: 400 })
    }

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `请根据以下候选人简历，推荐3个最匹配的岗位方向：\n\n${resumeText.slice(0, 4000)}`,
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
    console.error('recommend-jobs error:', err)
    // API 失败时返回 Mock 数据，保证页面可用
    return NextResponse.json({ result: MOCK_DATA, is_mock: true })
  }
}
