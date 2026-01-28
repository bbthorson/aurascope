import { z } from 'zod';

const schema = z.string().url();
const malicious = 'javascript:alert(1)';

try {
  schema.parse(malicious);
  console.log('Allowed javascript:');
} catch (e) {
  console.log('Blocked javascript:');
}
