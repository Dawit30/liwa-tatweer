"use client";

/**
 * Tracks how many in-app pages sit behind the current one in this tab, so a
 * Back button can use history when it stays inside Hayyak and a sensible parent
 * page when the visitor arrived directly (shared link, installed app start).
 */
let depth = 0;
let popping = false;

export function onPop() {
  popping = true;
  depth = Math.max(0, depth - 1);
}

export function onRouteChange(isFirst: boolean) {
  if (isFirst) return;
  if (popping) popping = false;
  else depth += 1;
}

export const canGoBack = () => depth > 0;
