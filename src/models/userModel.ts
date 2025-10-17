import z from "zod";

// 公共枚举
const BillingPreferenceEnum = z.enum(["pass", "topup"]);

// 基础 User 模型（数据库完整记录）
export const UserSchema = z.object({
  user_id: z.string(),                          // 主键
  openid: z.string(),                           // 外部唯一ID
  username: z.string(),                         // 用户名
  birthday: z.string().nullable().optional(),   // 生日
  billing_preference: BillingPreferenceEnum,    // 计费方式
  admin: z.preprocess(                          // 是否为管理员
    (val) => {
      if (val === 1 || val === "1") return true;
      if (val === 0 || val === "0") return false;
      return val;
    },
    z.boolean().default(false)
  ),
  created_at: z.string(),                       // 创建时间
  updated_at: z.string(),                       // 更新时间
});

// 创建用户 Schema
export const CreateUserSchema = z.object({
  user_id: z.string(),                                        // 必填
  openid: z.string(),                                         // 必填
  username: z.string(),                                       // 必填
  birthday: z.string().nullable().optional(),                 // 可选
  billing_preference: BillingPreferenceEnum.default("pass"),  // 默认 pass
  created_at: z.string().optional(),                          // 可选
  updated_at: z.string().optional(),                          // 可选
});

export const UpdateUserSchema = z.object({
  username: z.string().nullable().optional(),            // 可更新
  birthday: z.string().nullable().optional(),            // 可更新
  billing_preference: BillingPreferenceEnum.optional(),  // 可更新
  updated_at: z.string().optional(),                     // 可更新
});

export const UserListSchema = z.array(UserSchema);

export const CreateUserByOpenIdSchema = z.object({
  openid: z.string(),
});

export type User = z.infer<typeof UserSchema>;
export type UserList = z.infer<typeof UserListSchema>;
export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;