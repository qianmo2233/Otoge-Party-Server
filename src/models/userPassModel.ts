import { z } from "zod";

export const UserPassSchema = z.object({
    id: z.string().uuid(), // UUID，主键，非空

    user_id: z.string().uuid().nonempty(), // 引用 users.user_id，非空

    pass_id: z.string().uuid().nonempty(), // 引用 passes.id，非空

    hours_remaining: z
        .number({
            required_error: "hours_remaining is required",
            invalid_type_error: "hours_remaining must be a number",
        })
        .nonnegative(), // 必填，且应 >= 0

    activated_at: z
        .string()
        .datetime({ message: "activated_at must be a valid ISO datetime" })
        .optional(), // 可选，数据库有默认值 CURRENT_TIMESTAMP

    valid_until: z
        .string()
        .datetime({ message: "valid_until must be a valid ISO datetime" })
        .nullable()
        .optional(), // 可为空（仍然保留 datetime 格式）
});

/**
 * 创建用 Schema
 * - id 自动生成，不由客户端传入
 * - activated_at 可省略
 */
export const CreateUserPassSchema = UserPassSchema.omit({
    id: true,
    activated_at: true,
});

/**
 * 更新用 Schema
 * - id 必填
 * - 其他字段可选
 */
export const UpdateUserPassSchema = UserPassSchema.extend({
    id: z.string().uuid(),
}).partial({
    user_id: true,
    pass_id: true,
    hours_remaining: true,
    activated_at: true,
    valid_until: true,
});

export type UserPass = z.infer<typeof UserPassSchema>;