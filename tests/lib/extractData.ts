import { ExtractData } from '../../extractSprites';
import { join } from 'path';
import { readFileSync } from 'fs';

// Read rather than imported, which Node's own TypeScript support refuses.
export const extractData: ExtractData = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'extract-data.json')).toString()
);
