import { cn } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import { SidebarItem } from "./sidebar-item";
import { ClerkLoading, ClerkLoaded,UserButton } from "@clerk/nextjs";
import { Loader } from "lucide-react";
// 在定义这个组件能接收哪些“参数”
type Props = {
    className?: string;
}
// “我要做一个默认是蓝色、固定在左侧的侧边栏。如果你在别处调用我时想改我的颜色或间距，你可以通过 className 传给我，我会通过 cn 函数把自己原来的样式换掉。”
export const Sidebar = ({ className }: Props) => {
    return (
        // cn函数：它会把两个样式合并。如果外部传了冲突的样式（比如背景色），它会自动让后传入的样式（即你的 className）生效，覆盖掉默认样式。
        <div className={cn("flex h-full lg:w-[256px] lg:fixed left-0 top-0 px-4 border-r-2 flex-col",
            className
        )}>
           <Link href="/learn">
            <div className='pt-8 pl-4 pb-7 flex items-center gap-x-3'>
                <Image alt="Mascot" src="/mascot.svg" height={40} width={40} />
                <h1 className='text-2xl font-extrabold text-green-600 tracking-wide'>Lingo</h1>
            </div>
            </Link>
            <div className="flex flex-col gap-y-2 flex-1">
            <SidebarItem label = "learn" href="/learn"iconSrc="/learn.svg"/>
            <SidebarItem label = "leaderboard" href="/leaderboard"iconSrc="/leaderboard.svg"/>
            <SidebarItem label = "quests" href="/quests"iconSrc="/quests.svg"/>
            <SidebarItem label = "shop" href="/shop"iconSrc="/shop.svg"/>
            </div>
            <div className="p-4">
                <ClerkLoading>
                    <Loader className="h-5 w-5 text-muted-foreground animate-spin" />
                </ClerkLoading>
                <ClerkLoaded>
                    <UserButton />
                </ClerkLoaded>
            </div>
        </div>
    )
}