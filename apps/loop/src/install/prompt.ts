import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline/promises';

export const tty = (): boolean => Boolean(stdin.isTTY && stdout.isTTY);

export const ask = async (text: string): Promise<string> => {
  const rl = createInterface({ input: stdin, output: stdout });

  rl.on('SIGINT', () => process.exit(130));

  try {
    return (await rl.question(text)).trim();
  } finally {
    rl.close();
  }
};
