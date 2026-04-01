import { cache } from "react"
import db from "./drizzle"
import { auth } from "@clerk/nextjs/server"
import { eq, asc } from "drizzle-orm"
import { userProgress, courses, units, challenges, challengeProgress, lessons, challengeOptions, userSubscription } from "./schema"

export const getCourses = cache(async () => {
  const data = await db.query.courses.findMany()
  return data
})

// 获取“当前登录用户”的学习进度（包括正在学的课程）
/**
 * cache(...):Next.js 的缓存函数,第一次调用去数据库查，第二次调用直接去缓存中查
 * findFirst：找到第一条符合条件的数据
 * where 条件：userId == 当前登录用户
 * with：联表查询，把这个 userProgress 对应的课程一起查出来
 */
export const getUserProgress = cache(async () => {
  const { userId } = await auth()//获取当前用户是谁

  if (!userId) {
    return null;
  }

  const data = await db.query.userProgress.findFirst({
    where: eq(userProgress.userId, userId),
    with: {
      activeCourse: true,

    }
  })
  return data
})

export const getUnits = cache(async () => {
  const { userId } = await auth()
  const userProgress = await getUserProgress()

  if (!userId || !userProgress?.activeCourseId) {
    return []
  }
  const data = await db.query.units.findMany({
    orderBy: (units, { asc }) => [asc(units.order)],
    where: eq(units.courseId, userProgress.activeCourseId),
    with: {
      lessons: {
        orderBy: (lessons, { asc }) => [asc(lessons.order)],
        with: {
          challenges: {
            orderBy: (challenges, { asc }) => [asc(challenges.order)],
            with: {
              challengeProgress: {
                where: eq(challengeProgress.userId, userId)
              }
            }
          }
        }
      }
    }
  })
  const normalizedData = data.map((unit) => {

    const lessonsWithCompletedStatus = unit.lessons.map((lesson) => {
      //这里要理一下为什么要加这个if
      if (
        lesson.challenges.length === 0
      )
        return { ...lesson, completed: false }
      const allCompletedChallenges = lesson.challenges.every((challenge) => {
        return challenge.challengeProgress
          && challenge.challengeProgress.length > 0
          && challenge.challengeProgress.every((progress) => progress.completed)
      })

      return { ...lesson, completed: allCompletedChallenges }
    })
    return { ...unit, lessons: lessonsWithCompletedStatus }
  })

  return normalizedData
})

export const getCourseById = cache(async (courseId: number) => {
  const data = await db.query.courses.findFirst({
    where: eq(courses.id, courseId),
    with: {
      units: {
        orderBy: (units, { asc }) => [asc(units.order)],
        with: {
          lessons: {
            orderBy: (lessons, { asc }) => [asc(lessons.order)],
          }
        }
      }
    }
  })
  return data
})

/**
 * 当前用户在当前课程中，第一节“还没完成”的 lesson
 *  units：按 order（序号）升序排列。
    with: { lessons: ... }：联表查询该单元下的所有课时。
    with: { challenges: ... }：再往深处走，查出每课时包含的所有练习题。
    with: { challengeProgress: ... }：查出当前用户对这些题目的完成记录。

    flatMap 展平 lessons

    some：只要有一个满足条件 → 返回 true

    find:找第一个符合条件的
 * 
 */
export const getCourseProgress = cache(async () => {
  // 加花括号是因为 auth() 函数返回的是一个对象，而这里只需要这个对象里的其中一个属性。
  const { userId } = await auth()
  const userProgress = await getUserProgress()
  // 没登录或没选课，直接结束
  if (!userId || !userProgress?.activeCourseId) {
    return null
  }

  // 查数据库 → 当前课程下所有 unit + lesson + challenge + progress
  const unitsInActiveCourse = await db.query.units.findMany({
    orderBy: (units, { asc }) => [asc(units.order)],
    where: eq(units.courseId, userProgress.activeCourseId),
    with: {
      lessons: {
        // (数据表, { 排序方法 }) => [ 排序规则列表 ]
        orderBy: (lessons, { asc }) => [asc(lessons.order)],
        with: {
          unit: true,
          challenges: {
            with: {
              challengeProgress: {
                where: eq(challengeProgress.userId, userId)
              }
            }
          }
        }
      }
    }
  })
  const firstUncompletedLesson = unitsInActiveCourse
    .flatMap((unit) => unit.lessons)
    .find((lesson) => {
      return lesson.challenges.some((challenge) => {
        return !challenge.challengeProgress
          || challenge.challengeProgress.length === 0
          || challenge.challengeProgress.some((progress) => progress.completed === false)
      });
    });
  return {
    activeLesson: firstUncompletedLesson,
    activeLessonId: firstUncompletedLesson?.id,

  }
})

export const getLesson = cache(async (id?: number) => {
  const { userId } = await auth();

  if (!userId) {
    return null;
  }

  const courseProgress = await getCourseProgress();

  const lessonId = id || courseProgress?.activeLessonId;

  if (!lessonId) {
    return null;
  }

  const data = await db.query.lessons.findFirst({
    where: eq(lessons.id, lessonId),
    with: {
      challenges: {
        orderBy: (challenges, { asc }) => [asc(challenges.order)],
        with: {
          challengeOptions: true,
          challengeProgress: {
            where: eq(challengeProgress.userId, userId),
          },
        },
      },
    },
  });

  if (!data || !data.challenges) {
    return null;
  }

  const normalizedChallenges = data.challenges.map((challenge) => {
    const completed = challenge.challengeProgress
      && challenge.challengeProgress.length > 0
      && challenge.challengeProgress.every((progress) => progress.completed)

    return { ...challenge, completed };
  });

  return { ...data, challenges: normalizedChallenges }
});

export const getLessonPercentage = cache(async () => {
  const courseProgress = await getCourseProgress();

  if (!courseProgress?.activeLessonId) {
    return 0;
  }

  const lesson = await getLesson(courseProgress.activeLessonId);

  if (!lesson) {
    return 0;
  }

  const completedChallenges = lesson.challenges
    .filter((challenge) => challenge.completed);
  const percentage = Math.round(
    (completedChallenges.length / lesson.challenges.length) * 100,
  );

  return percentage;
});

//一天的毫秒数
const DAY_IN_MS = 86_400_000;
export const getUserSubscription = cache(async () => {
  const { userId } = await auth();

  if (!userId) return null;

  const data = await db.query.userSubscription.findFirst({
    where: eq(userSubscription.userId, userId),
  });

  if (!data) return null; //// 如果数据库里没有该用户的订阅记录，返回 null

  const isActive =
    data.stripePriceId && // 条件 A：必须有一个有效的价格 ID（说明买过东西）
    data.stripeCurrentPeriodEnd?.getTime()! + DAY_IN_MS > Date.now();
  //获取数据库里记录的“订阅结束时间”的毫秒值。加上那一天的缓冲期,判断这个“宽限后的结束时间”是否晚于“现在”。
  //如果是，说明用户还在有效期内。如果不是，说明会员已经过期了。

  return {
    ...data,
    isActive: !!isActive,
  };
});

export const getTopTenUsers = cache(async () => {
  const { userId } = await auth();

  if (!userId) {
    return [];
  }

  const data = await db.query.userProgress.findMany({
    orderBy: (userProgress, { desc }) => [desc(userProgress.points)],
    limit: 10,
    columns: {
      userId: true,
      userName: true,
      userImageSrc: true,
      points: true,
    },
  });

  return data;
});
