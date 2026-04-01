"use client"
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Check, Crown, Star } from "lucide-react";
// 1. 引入核心组件（带 Children 版本最适合多邻国）
import {
    CircularProgressbarWithChildren,
    buildStyles
} from "react-circular-progressbar";
// 2. 关键！引入官方提供的 CSS 样式
import "react-circular-progressbar/dist/styles.css";

import { cn } from "@/lib/utils";

// 在变量名后面加个问号 ?，意思是：“这个数据你可以传给组件，也可以不传。”
type Props = {
    id: number;
    index: number;
    totalCount: number;
    locked?: boolean;
    current?: boolean;
    percentage: number
}

export const LessonButton = ({
    id,
    index,
    totalCount,
    locked,
    current,
    percentage
}: Props) => {
    // “S 型错落排列”，每 8 个课时，这一组摆动就会完整地循环一次
    // 取模，用来确定当前这个课时处于周期的第几个位置。
    const cycleLength = 8
    const cycleIndex = index % cycleLength

    /**
 * 正数 (1, 2)：按钮向右滑。
   零 (0)：按钮在中间。
   负数 (-1, -2)：按钮向左滑。
 */
    let indentationLevel
    if (cycleIndex <= 2) {
        indentationLevel = cycleIndex
    } else if (cycleIndex <= 4) {
        indentationLevel = 4 - cycleIndex
    } else if (cycleIndex <= 6) {
        indentationLevel = 4 - cycleIndex
    } else {
        indentationLevel = cycleIndex - 8
    }

    const rightPosition = indentationLevel * 40
    const isFirst = index === 0
    const isLast = index === totalCount
    const isCompleted = !current && !locked

    const Icon = isCompleted ? Check : isLast ? Crown : Star
    const href = isCompleted ? `/lesson/${id}` : "/lesson"
    return (
        /**
         * pointer-events 是一个 CSS 属性，它决定了 HTML 元素如何响应鼠标、触摸、刻度盘等指针设备。
         * auto (默认值)：元素表现正常。你可以点击它、悬停（hover）在它上面、触发点击事件。
            none (禁用感应)：元素变得像空气一样。
            你的鼠标点击会直接“穿透”这个元素，点到它背后的东西。
            <a> 标签（Link）的跳转功能会失效。
            所有的 :hover 效果（比如变色、放大）都会消失。
         */
        <Link href={href} aria-disabled={locked} style={
            {
                pointerEvents: locked ? "none" : "auto"
            }
        }>
            <div
                className="relative"
                style={{
                    right: `${rightPosition}px`,
                    marginTop: isFirst && !isCompleted ? 60 : 24,
                }}
            >
                {current ? (
                    <div className="h-[102px] w-[102px] relative">
                        <div className="absolute -top-6 left-2.5 px-3 py-2.5 border-2 font-bold uppercase text-green-500 bg-white rounded-xl animate-bounce tracking-wide z-10">
                            Start
                            <div
                                className="absolute left-1/2 -bottom-2 w-0 h-0 border-x-8 border-x-transparent border-t-8 transform -translate-x-1/2"
                            />
                        </div>
                        {/* 如果进度数据算不出来，就显示 0，否则显示实际进度。 */}
                        <CircularProgressbarWithChildren
                            value={Number.isNaN(percentage) ? 0 : percentage}
                            styles={{
                                path: {
                                    stroke: "#4ade80",
                                },
                                trail: {
                                    stroke: "#e5e7eb",
                                },
                            }}
                        >
                            <Button
                                size="rounded"
                                variant={locked ? "locked" : "secondary"}
                                className="h-[70px] w-[70px] border-b-8"
                            >
                                <Icon
                                    className={cn(
                                        "h-10 w-10",
                                        locked
                                            ? "fill-neutral-400 text-neutral-400 stroke-neutral-400"
                                            : "fill-primary-foreground text-primary-foreground",
                                        isCompleted && "fill-none stroke-[4]"
                                    )}
                                />
                            </Button>
                        </CircularProgressbarWithChildren>
                    </div>
                )
                    : (
                        <div>
                            <Button
                                size="rounded"
                                variant={locked ? "locked" : "secondary"}
                                className="h-[70px] w-[70px] border-b-8"
                            >
                                <Icon
                                    className={cn(
                                        "h-10 w-10",
                                        locked
                                            ? "fill-neutral-400 text-neutral-400 stroke-neutral-400"
                                            : "fill-primary-foreground text-primary-foreground",
                                        isCompleted && "fill-none stroke-[4]"
                                    )}
                                />
                            </Button>
                        </div>
                    )
                }
            </div>
        </Link>
    )
}