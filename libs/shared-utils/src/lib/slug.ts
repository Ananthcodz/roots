export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

export function generateUniqueSlug(base: string, suffix?: string | number): string {
  const slug = slugify(base);
  return suffix !== undefined ? `${slug}-${suffix}` : slug;
}
