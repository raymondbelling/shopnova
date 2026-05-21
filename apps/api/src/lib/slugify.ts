export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[àáâãäå]/g, 'a').replace(/[èéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i').replace(/[òóôõö]/g, 'o')
    .replace(/[ùúûü]/g, 'u').replace(/ñ/g, 'n')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim().replace(/\s+/g, '-').replace(/-+/g, '-');
}

export async function uniqueSlug(
  base: string,
  checkExists: (slug: string) => Promise<boolean>,
  suffix?: string,
): Promise<string> {
  const root = slugify(base);
  const candidate = suffix ? `${root}-${suffix}` : root;
  if (!(await checkExists(candidate))) return candidate;
  for (let i = 2; i < 1000; i++) {
    const s = `${root}-${i}`;
    if (!(await checkExists(s))) return s;
  }
  throw new Error(`Cannot generate unique slug for: ${base}`);
}
