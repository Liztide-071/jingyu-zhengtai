/** 形象包里有、dsh-pet@0.2.12 的 config 没有引用的三段。文件名来自用户提供的原片，不是新画的动作。 */
export const SLEEP_ENTER = "睡觉-开始";
export const SLEEP_LOOP = "睡觉-循环";
export const SLEEP_WAKE = "睡觉-起来";
export const SLEEP_NAMES = [SLEEP_ENTER, SLEEP_LOOP, SLEEP_WAKE] as const;

export type SleepMode = "enter" | "loop" | "wake";
