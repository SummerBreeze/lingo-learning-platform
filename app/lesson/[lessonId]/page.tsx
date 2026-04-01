import { redirect } from "next/navigation";

import { getLesson, getUserProgress, getUserSubscription } from "@/db/queries";

import { Quiz } from "../quize";

type Props = {
  params: Promise<{ lessonId: string }>; // 明确 params 是 Promise
};

const LessonIdPage = async ({ params }: Props) => {
  // 1. 先解构并等待 params
  const { lessonId } = await params;
  
  // 2. 转换 ID 类型
  const numericId = Number(lessonId);

  // 3. 并行获取数据
  const [lesson, userProgress, userSubscription] = await Promise.all([
    getLesson(numericId), // 确保 getLesson 内部严格按这个 ID 查询
    getUserProgress(),
    getUserSubscription(),
  ]);

  // 4. 健壮性检查
  if (!lesson || !userProgress) {
    redirect("/learn");
  }

  const initialPercentage = lesson.challenges.length > 0 
    ? (lesson.challenges.filter((c) => c.completed).length / lesson.challenges.length) * 100 
    : 0;

  return (
    <Quiz
      initialLessonId={lesson.id}
      initialLessonChallenges={lesson.challenges}
      initialHearts={userProgress.hearts}
      initialPercentage={initialPercentage}
      userSubscription={userSubscription}
    />
  );
};
export default LessonIdPage;
