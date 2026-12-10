import { styleText } from 'node:util';

const tag = (name: string) => styleText('cyan', name.padEnd(24));

export const log = {
  info: (name: string, message: string) => console.log(`${tag(name)} ${message}`),
  success: (name: string, message: string) => console.log(`${tag(name)} ${styleText('green', message)}`),
  warn: (name: string, message: string) => console.warn(`${tag(name)} ${styleText('yellow', message)}`),
  error: (name: string, message: string) => console.error(`${tag(name)} ${styleText('red', message)}`),
};
