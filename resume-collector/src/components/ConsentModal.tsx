'use client'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Shield, Database, Lock, Eye } from 'lucide-react'

interface ConsentModalProps {
  open: boolean
  onAccept: () => void
}

export default function ConsentModal({ open, onAccept }: ConsentModalProps) {
  return (
    <Dialog open={open}>
      <DialogContent className="max-w-lg" onPointerDownOutside={(e: Event) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Shield className="h-6 w-6 text-blue-600" />
            数据隐私授权说明
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <p className="text-sm text-muted-foreground">
            在开始简历信息采集前，请仔细阅读以下说明并同意授权。
          </p>

          <div className="rounded-lg border bg-blue-50 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <Database className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-blue-900">数据使用目的</p>
                <p className="text-xs text-blue-700 mt-1">
                  您提供的简历信息仅用于本校就业指导中心的就业服务，包括岗位推荐、就业指导和数据统计分析。
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Lock className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-blue-900">数据存储与安全</p>
                <p className="text-xs text-blue-700 mt-1">
                  您的信息将加密存储在学校数据库中，仅授权人员可访问，不会向第三方商业机构出售或泄露。
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Eye className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-blue-900">您的权利</p>
                <p className="text-xs text-blue-700 mt-1">
                  您有权随时查阅、修改或删除您的个人信息，可联系就业中心（employment@school.edu.cn）行使权利。
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="text-xs">符合个人信息保护法</Badge>
            <Badge variant="outline" className="text-xs">数据最小化原则</Badge>
            <Badge variant="outline" className="text-xs">高校数据合规</Badge>
          </div>

          <p className="text-xs text-muted-foreground">
            点击"同意并开始"即表示您已阅读并同意上述数据使用条款，授权本校就业指导中心收集和使用您的简历信息。
          </p>
        </div>

        <DialogFooter>
          <Button onClick={onAccept} className="w-full bg-blue-600 hover:bg-blue-700">
            同意并开始
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
