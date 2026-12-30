import { ExtractData } from './extractSprites';
export declare const editions: string[];
export type FoundFiles = {
  sheets: {
    [file: string]: string;
  };
  missing: string[];
  palettes: (string | undefined)[];
  units: {
    [name: string]: string;
  };
  animation: (unit: string, name: string) => string | undefined;
};
export declare const findFiles: (
  paths: string[],
  data: ExtractData
) => FoundFiles;
