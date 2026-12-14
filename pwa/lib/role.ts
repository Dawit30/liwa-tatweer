/**
 * The role picked on the landing page. Used ONLY to choose where a signed-out
 * person lands next time; permissions come from the Supabase session and RLS.
 */
export type Role = "visitor" | "farmer";
export const ROLE_COOKIE = "liwa_role";

export function rememberRole(role: Role) {
  document.cookie = `${ROLE_COOKIE}=${role}; path=/; max-age=31536000; samesite=lax`;
}
