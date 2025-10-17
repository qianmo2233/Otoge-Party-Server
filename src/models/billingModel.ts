import z from "zod";

export const BillingBaseSchema = z.object({
    id: z.string().uuid(),                        // 账单 ID
    user_id: z.string().uuid(),                   // 用户 ID
    service_id: z.string().uuid(),                // 服务 ID
    start_time: z.string(),                       // 计费起始时间戳, ISO 格式字符串
    end_time: z.string().nullable(),              // 计费终止时间戳 可为 null
    billing_hours: z.number().nullable(),         // 计费时长 可为 null
    use_topup: z.boolean().default(false),        // 是否使用储值卡结算, 默认 false
    use_pass: z.boolean().default(false),         // 是否使用 Pass 结算, 默认 false
    final_price: z.number().nullable(),           // 最终价格 可为 null
    source_pass_id: z.string().uuid().nullable(), // 用于结算的 Pass ID 可为 null
    completed: z.boolean().default(false),        // 是否结算完毕, 默认 false
});

export const CreateBillingSchema = z.object({
    id: z.string().uuid().optional(),
    user_id: z.string().uuid(),
    service_id: z.string().uuid(),
    start_time: z.string(),
    end_time: z.string().nullable().optional(),
    billing_hours: z.number().nullable().optional(),
    use_topup: z.boolean().optional().default(false),
    use_pass: z.boolean().optional().default(false),
    final_price: z.number().nullable().optional(),
    source_pass_id: z.string().uuid().nullable().optional(),
    completed: z.boolean().optional().default(false),
});

const withCompletionValidation = <T extends z.ZodTypeAny>(schema: T) =>
    schema.refine(
        (data: any) => {
            if (data.completed === true) {
                return data.end_time !== null && data.end_time !== undefined &&
                    data.final_price !== null && data.final_price !== undefined
            }
            return true
        },
        {
            message: "When 'completed' is true, both 'end_time' and 'final_price' are required.",
            path: ["completed"],
        }
    );

export const UpdateBillingSchema = withCompletionValidation(
    BillingBaseSchema.partial().extend({
        id: z.string().uuid(),
    })
)

export const BillingSchema = withCompletionValidation(BillingBaseSchema)
export type Billing = z.infer<typeof BillingSchema>
export type UpdateBillingInput = z.infer<typeof UpdateBillingSchema>