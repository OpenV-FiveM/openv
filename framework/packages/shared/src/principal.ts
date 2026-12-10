import { PRINCIPAL_PATTERN, type PrincipalId, type PrincipalType } from '@openv/contracts';

export const isPrincipalId = (value: unknown): value is PrincipalId =>
  typeof value === 'string' && PRINCIPAL_PATTERN.test(value);

export function principalId(type: PrincipalType, id: string | number): PrincipalId {
  const value = `${type}:${id}`;
  if (!isPrincipalId(value)) throw new RangeError(`invalid principal id: ${value}`);
  return value;
}

export function principalType(id: PrincipalId): PrincipalType {
  return id.slice(0, id.indexOf(':')) as PrincipalType;
}
