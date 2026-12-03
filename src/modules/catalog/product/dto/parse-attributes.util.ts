import { plainToInstance } from 'class-transformer';
import { ProductAttributeDto } from './product-attribute.dto';

export function parseAttributes({ value }: { value: unknown }): unknown {
  if (value === undefined || value === '') {
    return undefined;
  }

  let parsed: unknown = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return value;
    }
  }
  return Array.isArray(parsed) ? plainToInstance(ProductAttributeDto, parsed) : parsed;
}
