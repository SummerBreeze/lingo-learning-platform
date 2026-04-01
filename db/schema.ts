import { relations } from "drizzle-orm";
import { pgTable, serial, text, integer, pgEnum,boolean,timestamp } from "drizzle-orm/pg-core";
// pgTable: 告诉 Drizzle 我要定义一张 PostgreSQL 的表。
// serial: 一种特殊的数字类型，它会自动增长（1, 2, 3...），通常用来做 ID。
// text: 字符串类型，用来存文字。

//  在数据库里创建一个叫 id 的列。
// serial:每插入一门新课程，ID 会自动加 1。
// primaryKey() 表示它是主键，是每条数据的唯一标识

//课程表
export const courses = pgTable("courses",{
    id:serial("id").primaryKey(),
    title: text("title").notNull(),
    imageSrc:text("image_src").notNull(),
})

/**
 * relations:Drizzle提供的函数，用来定义数据库表之间的关系（类似外键关系的描述）
 * relations(courses, ...):我要给 courses 这张表定义关系
 * many(userProgress):一个 course 对应多个 userProgress,一个课程可以对应多个学习进度（userProgress）
 */
export const coursesRelations = relations(courses,({many}) => ({
    userProgress: many(userProgress),
    units:many(units)
}))

//单元表
export const units = pgTable("units", {
    id: serial("id").primaryKey(),
    title:text("title").notNull(),
    description:text("description").notNull(),
    courseId:integer("course_id").references(()=>courses.id,{onDelete:"cascade"}).notNull(),
    order:integer("order").notNull()

})

//一个单元对应一个课程，一个单元有多节课
export const unitsRelations = relations(units,({many,one}) => ({
        course: one(courses, {
            fields: [units.courseId],
            references:[courses.id]
        }),
        lessons: many(lessons)
    }
))

export const lessons = pgTable("lessons", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  unitId: integer("unit_id").references(() => units.id, { onDelete: "cascade" }).notNull(),
  order: integer("order").notNull(),
});

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
  unit: one(units, {
    fields: [lessons.unitId],
    references: [units.id],
  }),
  challenges: many(challenges),
}));

//在PostgreSQL里创建一个叫type的枚举类型，它的取值只能是"SELECT"或"ASSIST"
//SELECT为选择题，ASSISR为辅助题/听力题
export const challengesEnum = pgEnum("type", ["SELECT", "ASSIST"]);

export const challenges = pgTable("challenges", {
  id: serial("id").primaryKey(),
  lessonId: integer("lesson_id").references(() => lessons.id, { onDelete: "cascade" }).notNull(),
  type: challengesEnum("type").notNull(),
  question: text("question").notNull(),
  order: integer("order").notNull(),
});

export const challengesRelations = relations(challenges, ({ one, many }) => ({
  lesson: one(lessons, {
    fields: [challenges.lessonId],
    references: [lessons.id],
  }),
  challengeOptions: many(challengeOptions),
  challengeProgress: many(challengeProgress),
}));

export const challengeOptions = pgTable("challenge_options", {
  id: serial("id").primaryKey(),
  challengeId: integer("challenge_id").references(() => challenges.id, { onDelete: "cascade" }).notNull(),
  text: text("text").notNull(),
  correct: boolean("correct").notNull(),
  imageSrc: text("image_src"),
  audioSrc: text("audio_src"),
});

export const challengeOptionsRelations = relations(challengeOptions, ({ one }) => ({
  challenge: one(challenges, {
    fields: [challengeOptions.challengeId],
    references: [challenges.id],
  }),
}));

export const challengeProgress = pgTable("challenge_progress", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  challengeId: integer("challenge_id").references(() => challenges.id, { onDelete: "cascade" }).notNull(),
  completed: boolean("completed").notNull().default(false),
});

export const challengeProgressRelations = relations(challengeProgress, ({ one }) => ({
  challenge: one(challenges, {
    fields: [challengeProgress.challengeId],
    references: [challenges.id],
  }),
}));

 //.references(() => courses.id)建立了一个指向 courses 表中 id 字段的链接
    /*
    数据库引擎会强制执行一个规则：
    任何存入 active_course_id 的值，
    必须预先存在于 courses 表的 id 列中。
    如果你尝试存入一个不存在的课程 ID，数据库将拒绝该写入请求（Throw Error）
    CASCADE（级联）：如果 courses 表中 ID 为 1 的课程被删除了，
    那么数据库会自动扫描当前表，并将所有 active_course_id 为 1 的记录同步删除
    */ 
export const userProgress = pgTable("user_progress", {
    userId: text("user_id").primaryKey(),
    userName: text("user_name").notNull().default("alice"),
    userImageSrc:text("user_image_src").notNull().default("/mascot.svg"),
    activeCourseId:integer("active_course_id").references(() => courses.id,{
        onDelete:"cascade"
    }),
    hearts:integer("hearts").notNull().default(5),
    points:integer("points").notNull().default(0),
   
})

/**
 * one(courses, {...}):每一条 userProgress，只对应一个 course
 * fields:在userProgress这张表里，用 activeCourseId 这个字段
 * references:去对应 courses 表里的 id 字段
 * ctiveCourse:当我在代码里访问activeCourse ，
 * 请拿着当前进度表的activeCourseId，去courses表里找id相同的那个记录
 * 
 */
export const userProgressRelations = relations(userProgress,({one})=>({
    activeCourse: one(courses,{
        fields: [userProgress.activeCourseId],
        references: [courses.id]
    })
}))

export const userSubscription = pgTable("user_subscription", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  stripeCustomerId: text("stripe_customer_id").notNull().unique(),
  stripeSubscriptionId: text("stripe_subscription_id").notNull().unique(),
  stripePriceId: text("stripe_price_id").notNull(),
  // 记录用户当前订阅周期的结束时间。
  stripeCurrentPeriodEnd: timestamp("stripe_current_period_end").notNull(),
});
