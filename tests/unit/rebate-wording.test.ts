import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const LOCALES_DIR = join(import.meta.dir, '../../src/locales');
// The amounts members see are the rebate to share, never the broker's payment
const BROKER_PAID =
  /hoa hồng sàn trả|sàn trả nhánh|sàn trả \{|usd sàn trả|\{broker\} trả"|broker paid|"\{broker\} pays"|exchange pays|(broker|exchange) rebate/i;

describe('rebate wording', () => {
  it.each(['vi', 'en'])(
    'never calls the rebate to share the payment of the broker (%s)',
    (locale) => {
      const dir = join(LOCALES_DIR, locale);
      for (const file of readdirSync(dir)) {
        expect(readFileSync(join(dir, file), 'utf8')).not.toMatch(BROKER_PAID);
      }
    }
  );
});
