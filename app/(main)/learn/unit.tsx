import { lessons, units } from "@/db/schema"
import { UnitBanner } from "./unit-banner"
import { LessonButton } from "./lesson-button"
/**
 * $inferSelect:推断查询结果的类型
 * 等价于 type Lesson = { id: number; title: string; ... }
 * typeof lessons.$inferSelect & { completed: boolean }:
 * lessons既要包含数据库里lessons的所有字段
 * 还要额外多出一个completed字段（用来标识这一课用户是否学完了）
 */
// 1. lessons 是一个数组 []
// 2. 数组里的每个对象 = 数据库里的 lesson 字段 + 一个是否完成的布尔值

// 1. activeLesson 是当前正在学的那一课
    // 2. 它包含数据库 lesson 的字段，还通过 & 合并了它所属的 unit 完整信息
    // 3. | undefined 表示如果没在学习，这个值可以是空的
type Props = {
    id: number;
    order: number;
    title: string;
    description: string;
    lessons: (typeof lessons.$inferSelect & {
        completed: boolean
    })[];
    activeLesson:typeof lessons.$inferSelect & {
        unit: typeof units.$inferSelect;
    } | undefined;
    activeLessonPercentage: number;
}

export const Unit = ({
    id,
    title,
    description,
    lessons,
    activeLesson,
    activeLessonPercentage
}:Props) => {
    return (
        <>
        <UnitBanner
        title = {title}
        description = {description}
        />
        <div className="flex items-center flex-col relative">
            {lessons.map((lesson,index) => {
                // 拿当前循环到的这一课的 id，去和数据库里记录的用户“活跃课时” activeLesson.id 做对比。
                // 如果相等，isCurrent 就是 true，表示就是当前正在学习的这门课
                const isCurrent =  lesson.id === activeLesson?.id
                //这节课还没完成或者不是当前学习的这门课
                const isLocked = !lesson.completed && !isCurrent

                return (
                    <LessonButton 
                    key={lesson.id}
                    id={lesson.id}
                    index={index}
                    totalCount={lessons.length -1}
                    current={ isCurrent}
                    locked={isLocked}
                    percentage={activeLessonPercentage}
                    />
                )
            }) }
        </div>
        </>
    )
}