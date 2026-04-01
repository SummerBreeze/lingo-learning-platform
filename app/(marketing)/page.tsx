import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ClerkLoaded, ClerkLoading, Show, SignIn, SignInButton, SignOutButton, SignUpButton } from "@clerk/nextjs";
import { Loader } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <div className="max-w-[988px] mx-auto flex-1 w-full flex flex-col lg:flex-row items-center justify-center p-4 gap-x-20">
      <div className="relative w-[240px] h-[240px] lg:w-[424px] mb-8 lg:mb-0">
        {/* Next.js自带的图片组件 自动优化图片 自动lazy loading 自动responsive */}
        <Image src="/hero.svg" fill alt="Hero"></Image>
      </div>

      <div className="flex flex-col items-center gap-y-3 max-w-[330px] w-full">
        <h1 className="text-xl lg:text-3xl font-bold text-neutral-600 max-w-[480px] text-center">
          Learn, practice, and master new languages with Lingo.
        </h1>
        <ClerkLoading>
          <Loader className="h-5 w-5 text-muted-foreground animate-spin" />
        </ClerkLoading>
        <ClerkLoaded>
          {/* 未登录状态 */}
          <Show when="signed-out">
            {/*没有账号 注册按钮 */}
            <SignUpButton mode="modal">
              <Button size="lg" variant="secondary" className="w-full">
                Get Started
              </Button>
            </SignUpButton>

            {/* 已有账号，登录按钮 */}
            <SignInButton mode="modal">
              <Button size="lg" variant="primaryOutline" className="w-full">
                I already have an account
              </Button>
            </SignInButton>
          </Show>

          <Show when="signed-in">
            <Button
              size="lg"
              variant="secondary"
              className="w-full"
              render={
                <Link href="/learn">
                  Continue Learning
                </Link>
              }
            />
          </Show>
        </ClerkLoaded>
      </div>
    </div>
  )
}
