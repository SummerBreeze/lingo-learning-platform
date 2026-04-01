"use client"

import { challengeOptions, challenges, userSubscription } from "@/db/schema";
import { useState,useTransition } from "react";
import { Header } from "./header";
import { QuestionBubble } from "./question-bubble";
import { Challenge } from "./Challenge";
import { Footer } from "./footer";
import { upsertChallengeProgress } from "@/actions/challenge-progress";
import { toast } from "sonner";
import { reduceHearts } from "@/actions/user-progress";
import { useAudio,useWindowSize,useMount } from "react-use";
import Image from "next/image";
import { ResultCard } from "./result-card";
import { useRouter } from "next/navigation";
import Confetti from "react-confetti"
import { useHeartsModal } from "@/store/use-hearts-modal";
import { usePracticeModal } from "@/store/use-practice-modal";
type Props = {
    initialPercentage: number;
    initialHearts: number;
    initialLessonId: number;
    initialLessonChallenges: (typeof challenges.$inferSelect & {
        completed:boolean;
        challengeOptions:typeof challengeOptions.$inferSelect[]
    })[];
    userSubscription: typeof userSubscription.$inferSelect & {
        isActive:boolean;
    } | null;
}

export const Quiz = ({
    initialPercentage,
    initialHearts,
    initialLessonId,
    initialLessonChallenges,
    userSubscription
}: Props) => {

    const {open:openHeartsModal} = useHeartsModal()
    const {open:openPracticeModal} = usePracticeModal()

    useMount(()=>{
        if(initialPercentage === 100) {
            openPracticeModal
        }
    })
    const {width,height} = useWindowSize()
    const router = useRouter()
    const [finishAudio] = useAudio({src:"/finish.mp3",autoPlay:true})
    const [pending, startTransition] = useTransition()
    const [
        correctAudio,
        _c,
        correctControls
    ] = useAudio({src:"/incorrect.wav"})

     const [
        incorrectAudio,
        _i,
        incorrectControls
    ] = useAudio({src:"/correct.wav"})
    const [lessonId] = useState(initialLessonId)
    const [hearts, setHearts] = useState(initialHearts)
    const [percentage, setPercentage] = useState(()=>{
        return initialPercentage === 100 ? 0 : initialPercentage
    })

     // 把从服务器传过来的题目列表（initialLessonChallenges）存进状态里。
    const [challenges] = useState(initialLessonChallenges)
    const [activeIndex, setActiveIndex] = useState(()=>{
        // 1. 在题目列表里找：第一个“未完成”(!challenge.completed)的题目索引
        const unCompletedIndex = challenges.findIndex((challenge) => !challenge.completed)

        // 2. 如果找了一圈发现全做完了（findIndex 返回 -1），就回到第 0 题
        // 3. 否则，就停在那个没做完的题目索引上
        return unCompletedIndex === -1 ? 0 :unCompletedIndex //最后赋值给activeIndex的初始值
    })

    const [selectedOption, setSelectedOption] = useState<number>()
    const [status, setStatus] = useState<"correct" | "wrong" | "none">("none")

   // 拿出当前那道题的数据
    const challenge = challenges[activeIndex]
    const options = challenge?.challengeOptions ?? []

    const onNext = () => {
        setActiveIndex((current) => current+1)
    }
    const onSelect = (id: number) => {
        if(status !== "none") return;
        setSelectedOption(id);

    }
    const onContinue = () => {
        if(!selectedOption) return;
        if(status === "wrong") {
            setStatus("none")
            setSelectedOption(undefined)
            return;
        }
       
        if(status === "correct") {
            onNext()
            setStatus("none")
            setSelectedOption(undefined)
            return;
        }

        //从当前题目的所有选项（options）里，翻出那个 correct 属性为 true 的正确答案
        const correctOption = options.find((option)=>option.correct);
        if(!correctOption) return
        if(correctOption.id === selectedOption) {
            startTransition(()=>{
                upsertChallengeProgress(challenge.id)
                .then((response) => {
                    if(response?.error === "hearts") {
                        openHeartsModal()
                        return
                    }

                    correctControls.play()
                    setStatus("correct")
                    setPercentage((prev)=>prev+100/challenges.length)

                    //这是个练习
                    if(initialPercentage === 100) {
                        setHearts((prev)=>Math.min(prev+1,5))
                    }
                }).catch(()=>toast.error("出错了"))
            })
        } else {
            startTransition(()=> {
                reduceHearts(challenge.id)
                .then((res)=>{
                    if(res?.error==="hearts") {
                        openHeartsModal()
                        return
                        
                    }
                    incorrectControls.play()
                    setStatus("wrong")
                    if(!res?.error){
                        setHearts((prev)=>Math.max(prev-1,0))
                    }
                }).catch(()=>toast.error("出错了"))
            })
        }
    }

    if(!challenge) {
        return (
             <>
        {finishAudio}
        <Confetti
          width={width}
          height={height}
          recycle={false}
          numberOfPieces={500}
          tweenDuration={10000}
        />
        <div className="flex flex-col gap-y-4 lg:gap-y-8 max-w-lg mx-auto text-center items-center justify-center h-full">
          {/* 大屏幕版 */}
          <Image
            src="/finish.svg"
            alt="Finish"
            className="hidden lg:block"
            height={100}
            width={100}
          />
          {/* 移动端版 */}
          <Image
            src="/finish.svg"
            alt="Finish"
            className="block lg:hidden"
            height={50}
            width={50}
          />
          <h1 className="text-xl lg:text-3xl font-bold text-neutral-700">
            Great job! <br /> You&apos;ve completed the lesson.
          </h1>
          <div className="flex items-center gap-x-4 w-full">
            <ResultCard
              variant="points"
              value={challenges.length * 10}
            />
            <ResultCard
              variant="hearts"
              value={hearts}
            />
          </div>
        </div>
        <Footer
          lessonId={lessonId}
          status="completed"
          onCheck={() => router.push("/learn")}
        />
      </>
        )
    }

    // 如果是辅助题，标题固定
    const title = challenge.type === "ASSIST" ? "Select the correct meaning" :
    // 如果是选择题，标题就是题目本身
    challenge.question

    return (
        <>
        {incorrectAudio}
        {correctAudio}
        <Header 
        hearts = {hearts}
        percentage = {percentage}
        hasActiveSubscription = {!!userSubscription?.isActive}
        />
        <div className="flex-1">
            <div className="h-full flex items-center justify-center">
                <div className="lg:min-h-[350px] lg:w-[600px] w-full px-6 lg:px-0 flex-col gap-y-12">
                    <h1 className="ext-lg lg:text-3xl text-center lg:text-start font-bold text-neutral-700">
                       {title}
                    </h1>
                    <div>
                        {challenge.type === "ASSIST" && (
                            <QuestionBubble question={challenge.question}/>
                        )}
                    </div>
                    <Challenge 
                     options = {options}
                    onSelect = {onSelect}
                    status={status}
                    selectedOption = {selectedOption}
                    disabled={pending}
                    type={challenge.type}
                    />
                </div>
            </div>

        </div>
        <Footer 
        disabled = {pending||!selectedOption}
        status = {status}
        onCheck={onContinue}
        />
        </>
    )
}