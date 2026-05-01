export type SuccessEnvelope<T> = { success: true; data: T; meta: any | null };
export type ErrorEnvelope = { success: false; error: { code: string; message: string; fields: Record<string, string> | null } };
export function ok<T>(data: T, meta: any | null = null): SuccessEnvelope<T> { return { success: true, data, meta }; }
