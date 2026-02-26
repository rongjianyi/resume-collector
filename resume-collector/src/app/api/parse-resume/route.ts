import { anthropic } from '@/lib/claude'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: '未上传文件' }, { status: 400 })
    }

    const bytes = await file.arrayBuffer()
    const base64 = Buffer.from(bytes).toString('base64')
    const isImage = file.type.startsWith('image/')

    let messageContent: Array<Record<string, unknown>>

    if (isImage) {
      const mediaType = file.type as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'
      messageContent = [
        {
          type: 'image',
          source: { type: 'base64', media_type: mediaType, data: base64 },
        },
        {
          type: 'text',
          text: '请从这份简历图片中提取所有信息，以JSON格式返回，字段包括：name, phone, email, school, major, degree, graduation_year, gpa, skills(数组), internships(数组，每项含company/role/duration/description), projects(数组，每项含name/description/tech), awards(数组), job_intention, expected_city。只返回JSON，不要其他内容。',
        },
      ]
    } else {
      messageContent = [
        {
          type: 'document',
          source: { type: 'base64', media_type: 'application/pdf', data: base64 },
        } as Record<string, unknown>,
        {
          type: 'text',
          text: '请从这份简历中提取所有信息，以JSON格式返回，字段包括：name, phone, email, school, major, degree, graduation_year, gpa, skills(数组), internships(数组，每项含company/role/duration/description), projects(数组，每项含name/description/tech), awards(数组), job_intention, expected_city。只返回JSON，不要其他内容。',
        },
      ]
    }

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      messages: [{ role: 'user', content: messageContent as any }],
    })

    const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
    const cleanJson = text.replace(/```json\n?|\n?```/g, '').trim()
    const data = JSON.parse(cleanJson)

    return NextResponse.json({ data })
  } catch (error) {
    console.error('Parse resume error:', error)
    return NextResponse.json({ error: '解析失败，请确认文件格式正确' }, { status: 500 })
  }
}
