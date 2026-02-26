import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    console.log('[save-profile] 收到提交，字段列表：', Object.keys(body))
    console.log('[save-profile] 完整数据：', JSON.stringify(body, null, 2))

    // 显式映射字段，确保与 Supabase students 表列名完全一致，避免多余字段导致插入失败
    const record: Record<string, unknown> = {
      name:             body.name             ?? null,
      phone:            body.phone            ?? null,
      email:            body.email            ?? null,
      school:           body.school           ?? null,
      major:            body.major            ?? null,
      degree:           body.degree           ?? null,
      graduation_year:  body.graduation_year  ?? null,
      gpa:              body.gpa              ?? null,
      skills:           body.skills           ?? null,
      internships:      body.internships      ?? null,
      projects:         body.projects         ?? null,
      awards:           body.awards           ?? null,
      job_intention:    body.job_intention    ?? null,
      expected_city:    body.expected_city    ?? null,
      completion_rate:  body.completion_rate  ?? 0,
      raw_conversation: body.raw_conversation ?? null,
      consent_given:    body.consent_given    ?? false,
      collection_method: body.collection_method ?? 'chat',
    }

    console.log('[save-profile] 准备写入 Supabase，record keys：', Object.keys(record))

    const { data, error } = await supabase.from('students').insert([record]).select()

    if (error) {
      console.error('[save-profile] Supabase 插入错误：', error)
      // 如果是列不存在错误，给出提示帮助排查
      if (error.message?.includes('column')) {
        console.error('[save-profile] 提示：Supabase students 表可能缺少某些列，请检查表结构')
      }
      throw error
    }

    console.log('[save-profile] 插入成功，返回数据：', data)
    return NextResponse.json({ success: true, data })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '保存失败'
    console.error('[save-profile] 异常：', error)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
