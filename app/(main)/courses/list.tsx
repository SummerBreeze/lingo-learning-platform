"use client";

import { courses, userProgress } from "@/db/schema";
import { Card } from "./card";
import { useRouter } from "next/navigation";
import { startTransition, useTransition } from "react";
import { upsetUserProgress } from "@/actions/user-progress";
import { toast } from "sonner";
type Props = {
    courses: typeof courses.$inferSelect[];//推断查询结果的类型
    /*相当于{
  id: number;
  title: string;
}
  courses 是一个数组，数组里的每一项，都是courses表查询出来的一行数据”*/
    activeCourseId?: typeof userProgress.$inferInsert.activeCourseId;
}

export const List = ({ courses, activeCourseId }: Props) => {
    /**
     * useRouter():
     * Next.js 提供的一个 React Hook，
     * 允许你在代码里通过逻辑（比如点击按钮、表单提交成功后）来改变浏览器的 URL
     */
    const router = useRouter()

    /**
     * useTransition 是 React 提供的一个用于优化用户体验的 Hook。
     * 它允许你将某些耗时的更新（比如请求数据库、跳转页面）标记为“低优先级”，
     * 从而保证页面的按钮点击、动画等交互不会卡顿。
     * pending (布尔值)：表示“过渡状态是否正在进行中”。
        当 startTransition 里的代码正在执行时，pending 为 true。
        当执行完毕，页面完成渲染后，pending 自动变为 false。
        用途：可以用它来显示加载中的效果（比如让按钮变灰色、显示转圈圈），防止用户在等待时重复点击。
     startTransition (函数)：这是一个“包裹器”。
        你把所有“重活儿”（比如调用 router.push 或者更新复杂的 State）丢进这个函数的括号里。
        核心能力：它告诉 React：“这部分更新不用急，如果用户这时候点了别的按钮，优先响应用户的点击，别让页面卡死在那。”
     */
    const [pending, startTransition] = useTransition()

    const onClick = (id: number) => {
        if(pending) return

        if(id === activeCourseId) {
            return router.push("/learn")
        }

        startTransition(()=> {
            upsetUserProgress(id)
            .catch(()=>toast.error("出错了"))
        })
    }

    return (
        <div className="pt-6 grid grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-4">
            {
                courses.map((course) => (
                    <Card
                        key={course.id}
                        id={course.id}
                        title={course.title}
                        imageSrc={course.imageSrc}
                        onClick={onClick}
                        disabled={pending}
                        active={course.id === activeCourseId}
                    />
                ))
            }

        </div>

    )
}