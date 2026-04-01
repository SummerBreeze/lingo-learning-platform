// import { clerkMiddleware } from '@clerk/nextjs/server';

// export default clerkMiddleware();

// export const config = {
//   matcher: [
//     // Skip Next.js internals and all static files, unless found in search params
//     '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
//     // Always run for API routes
//     '/(api|trpc)(.*)',
//   ],
// };
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

// 1. 定义公开路由匹配器
// 这里包含了首页和你的 Stripe Webhook 路径
const isPublicRoute = createRouteMatcher([
  '/', 
  '/api/webhooks/stripe'
]);

export default clerkMiddleware(async (auth, request) => {
  // 2. 如果当前请求的路由不在公开列表中，则执行保护逻辑
  if (!isPublicRoute(request)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // 保持你原本的 matcher 配置不变，它已经很好地处理了静态资源排除
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // 始终为 API 路由运行
    '/(api|trpc)(.*)',
  ],
};