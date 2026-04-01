// 当用户选择一个课程时，把这个课程设置为“当前学习课程”，并更新数据库里的用户进度
"use server"
import db from "@/db/drizzle"
import { getCourseById, getUserProgress, getUserSubscription } from "@/db/queries"
import { challengeProgress, challenges, userProgress } from "@/db/schema"
import { auth, currentUser } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { and, eq } from "drizzle-orm"
import { POINTS_TO_REFILL } from "@/constants"
// “作为服务器端的守卫，先确认你是谁（Clerk auth），再根据你选的课程 ID，准备去数据库里更新你的学习档案。”
/**
 * 
 * auth():
 *  -从浏览器发送过来的 Cookie 或 Header 中提取加密令牌（JWT），并解析出当前登录用户的唯一标识符 userId
 *  -权限拦截:如果用户没有登录（比如清理了 Cookie 或者直接调用 API），auth() 返回的 userId 将是 null
 *  
 * 
 * currentUser(): 包含的具体内容
 *  -user.id: 用户唯一标识。
 *  -user.firstName / user.lastName: 真实姓名。
    -user.imageUrl: 用户的头像链接（比如他在 Google 登录时带过来的头像）。
    -user.emailAddresses: 一个包含所有已验证邮箱的数组。
 */
// 运行在服务器端的异步函数，专门用于处理用户数据的更新
/**
 *  1️⃣ 确认用户是谁（auth）
    2️⃣ 检查课程是否存在
    3️⃣ 查用户有没有学习记录
    4️⃣ 有 → 更新
        没有 → 创建
 * 
 */
export const upsetUserProgress = async (courseId: number) => {
    const { userId } = await auth()
    const user = await currentUser()

    if (!userId || !user) {
        throw new Error("Unauthorized")
    }

    const course = await getCourseById(courseId)
    if (!course) {
        throw new Error("Course not found")
    }
    // throw new Error("Test")

    if(!course.units.length || !course.units[0].lessons.length){
        throw new Error("Course is Empty")
    }

    const existingUserProgress = await getUserProgress()

    if (existingUserProgress) {
        await db.update(userProgress).set({
            activeCourseId: courseId,
            userName: user.firstName || "user",
            userImageSrc: user.imageUrl || "/mascot.svg"
        })
        revalidatePath("/courses")
        revalidatePath("/learn")
        redirect("/learn")
    }

    await db.insert(userProgress).values({
        userId,
        activeCourseId: courseId,
        userName: user.firstName || "user",
        userImageSrc: user.imageUrl || "/mascot.svg"
    })

    revalidatePath("/courses")
    revalidatePath("/learn")
    redirect("/learn")
}

export const reduceHearts = async (challengeId: number) => {
    const { userId } = await auth()
    if (!userId) {
        throw new Error("unauthorized")
    }
    const currentUserProgress = await getUserProgress()
    const userSubscription = await getUserSubscription()
    
    const challenge = await db.query.challenges.findFirst({
        where: eq(challenges.id, challengeId)
    })
    if (!challenge) {
        throw new Error("Challenge not found")
    }
    const lessonId = challenge.lessonId

    const existingChallengeProgress = await db.query.challengeProgress.findFirst({
        where: and(
            eq(challengeProgress.userId, userId),
            eq(challengeProgress.challengeId, challengeId)
        )
    })

    //如果数据库找到了记录 就说明这道题已经做过，是要练习用的
    const isPractice = !!existingChallengeProgress
    if (isPractice) {
        return { error: "practice" };
    }
    if (!currentUserProgress) {
        throw new Error("User progress not found")
    }
    if(userSubscription?.isActive) {
        return {error:"subscription"}
    }

    if (currentUserProgress.hearts === 0) {
        return { error: "hearts" }
    }

    await db.update(userProgress).set({
        hearts: Math.max(currentUserProgress.hearts - 1, 0)
    }).where(eq(userProgress.userId, userId))

    revalidatePath("/shop")
    revalidatePath("/learn");
    revalidatePath("/quests");
    revalidatePath("/leaderboard");
    revalidatePath(`/lesson/${lessonId}`);
}

export const refillHearts = async () => {
    const currentUserProgress = await getUserProgress();

    if (!currentUserProgress) {
        throw new Error("User progress not found");
    }

    if (currentUserProgress.hearts === 5) {
        throw new Error("Hearts are already full");
    }

    if (currentUserProgress.points < POINTS_TO_REFILL) {
        throw new Error("Not enough points");
    }

    await db.update(userProgress).set({
        hearts: 5,
        points: currentUserProgress.points - POINTS_TO_REFILL,
    }).where(eq(userProgress.userId, currentUserProgress.userId));

    revalidatePath("/shop");
    revalidatePath("/learn");
    revalidatePath("/quests");
    revalidatePath("/leaderboard");
};