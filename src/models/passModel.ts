import { z } from "zod";

export const PassSchema = z.object({
    id: z.string().uuid().optional(), // UUID（创建时可自动生成）
    name: z.string().min(1, "名称不能为空"),
    price: z.number().nonnegative("价格必须为非负数"),
    hours_included: z.number().positive("包含时长必须为正数"),
    valid_days: z.number().int().positive("有效天数必须为正整数"),
    daily_bonus_drink: z.boolean().default(false), // 默认 0
    extend_on_remaining: z.boolean().default(false), // 默认 0
    overuse_discount: z.number().min(0).max(1).nullable().optional(), // 可为 null, 表示无折扣
    support_discount: z.boolean().default(true), // 默认 1
    level: z.number().int().nullable().optional(), // 可为空
});

export type Pass = z.infer<typeof PassSchema>;