/**
 * Join CSS class names, skipping falsy values.
 * Useful with CSS Modules under `noUncheckedIndexedAccess`.
 */
export function classNames(
  ...parts: Array<string | false | null | undefined>
): string {
  return parts.filter((part): part is string => Boolean(part)).join(' ')
}

/** Read a CSS module class with a stable string fallback. */
export function cssModuleClass(
  styles: Record<string, string | undefined>,
  name: string,
): string {
  return styles[name] ?? ''
}
