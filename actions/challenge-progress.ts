"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import db from "@/db/drizzle";
import { getUserProgress,getUserSubscription } from "@/db/queries";
import { challengeProgress, challenges, userProgress,userSubscription } from "@/db/schema";

export const upsertChallengeProgress = async (challengeId: number) => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const currentUserProgress = await getUserProgress();
  const userSubscription = await getUserSubscription();

  if (!currentUserProgress) {
    throw new Error("User progress not found");
  }

  const challenge = await db.query.challenges.findFirst({
    where: eq(challenges.id, challengeId)
  });

  if (!challenge) {
    throw new Error("Challenge not found");
  }

  const lessonId = challenge.lessonId;
  /**
   * and:逻辑"与"。要求括号里的所有条件必须同时满足。
   */
  //用户有无做过这道题，如果能查询到说明有做过
  const existingChallengeProgress = await db.query.challengeProgress.findFirst({
    where: and(
      eq(challengeProgress.userId, userId), // 这条记录的userId必须是当前登录的这个用户
      eq(challengeProgress.challengeId, challengeId), //这条记录的challengeId必须是当前正在做的这道题。
    ),
  });
  //!!转换为布尔值
  const isPractice = !!existingChallengeProgress;

  if (
    currentUserProgress.hearts === 0 &&
    !isPractice 
    &&!userSubscription?.isActive
  ) {
    return { error: "hearts" };
  }

  if (isPractice) {
    await db.update(challengeProgress).set({
      completed: true,
    })
      .where(
        eq(challengeProgress.id, existingChallengeProgress.id)
      );

    await db.update(userProgress).set({
      hearts: Math.min(currentUserProgress.hearts + 1, 5),
      points: currentUserProgress.points + 10,
    }).where(eq(userProgress.userId, userId));

    /**
     * revalidatePath("/learn"):
     * 失效全页缓存：
     *  原本存储在服务器内存中、
     *  已经生成的 /learn 页面 HTML 和 React Server Component (RSC) 数据会被立刻标记为“脏数据”
     * 清理数据缓存：
     *    如果该页面在渲染时调用了 fetch 或 db.query，这些被缓存的原始数据也会被清除。
     * 
     * 触发下一次渲染：
     *    当用户下一次导航或刷新该页面时，Next.js 发现缓存已空，
     *    被迫重新执行服务器端代码，从数据库获取最新数据，并生成全新的 UI。
     */
    //更新全站的数据展示
    revalidatePath("/learn");
    revalidatePath("/lesson");
    revalidatePath("/quests");
    revalidatePath("/leaderboard");
    revalidatePath(`/lesson/${lessonId}`);
    return;
  }

  await db.insert(challengeProgress).values({
    challengeId,
    userId,
    completed: true,
  });

  await db.update(userProgress).set({
    points: currentUserProgress.points + 10,
  }).where(eq(userProgress.userId, userId));

  revalidatePath("/learn");
  revalidatePath("/lesson");
  revalidatePath("/quests");
  revalidatePath("/leaderboard");
  revalidatePath(`/lesson/${lessonId}`);
};
