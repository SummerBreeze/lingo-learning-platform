"use client";

import { usePathname } from "next/navigation";
import { Button } from "./ui/button";
import Link from "next/link";
import Image from "next/image";

type Props = {
    label:string;
    iconSrc:string;
    href:string;
}
export const SidebarItem = ({label,iconSrc,href,}:Props) => {
    // usePathname():Next.js 供的一个Hook（钩子函数）
    // 它的作用是：让你的组件知道用户当前正停留在哪一个网页地址（URL）上
    const pathname = usePathname()
    const active = pathname === href
    return (
        <Button variant={active?"sidebarOutline":"sidebar"}
        className="justify-start h-[52px] pl-8" render={<Link href={href}>
            <Image src={iconSrc} alt={label} className="mr-5" height={32} width={32} /> {label}
        </Link>} >
           
        </Button>
    )
}