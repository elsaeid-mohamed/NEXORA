import { BadRequestException } from '@nestjs/common';

export function createSlug(text: string): string {
  const slug = text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  if (!slug) {
    throw new BadRequestException('Name must contain letters or numbers');
  }
  return slug;
}
