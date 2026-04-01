import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { Menu } from "lucide-react";
import { Sidebar } from "./sidebar";

export const MobileSidebar = () => {
    return (
        <Sheet>
            {/* trigger：开关：内部放了Menv图标（三条杠），本质上是一个按钮
            点击它就会触发sheet的打开动作*/}
            <SheetTrigger>
                <Menu className="text-white"/>
            </SheetTrigger>
            
{/* <SheetContent> (抽屉内容)这是点击后弹出来的那个面板。它里面包裹了 <Sidebar />
展示内容就是sidebar菜单
 */}
            <SheetContent className="p-0 z-[100]" side="left">
                <Sidebar />
            </SheetContent>
        </Sheet>
    )
}