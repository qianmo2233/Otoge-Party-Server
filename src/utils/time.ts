/**
 * 根据 start_time 与 end_time 计算 billing_hours
 * 规则：
 * - 第一小时前5分钟免费，超过记一小时
 * - 第二小时及以后每小时前15分钟免费，超过记一小时
 */
export function calculateBillingHours(start_time: string, end_time: string): number {
    const start = new Date(start_time).getTime();
    const end = new Date(end_time).getTime();
    if (isNaN(start) || isNaN(end) || end <= start) return 0;

    const minutes = (end - start) / 60000; // 总分钟数

    // 第一小时规则
    if (minutes <= 5) {
        return 0;
    } else if (minutes <= 65) {
        return 1;
    }

    // 超过第一小时部分
    let remaining = minutes - 60; // 去掉第一个小时
    let hours = 1; // 第一小时已计费

    // 从第二小时起每小时前15分钟免费
    while (remaining > 0) {
        if (remaining <= 15) {
            // 在宽限期内，不再加小时
            break;
        }
        hours += 1;
        remaining -= 60; // 每小时段
    }

    return hours;
}