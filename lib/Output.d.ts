export declare class OutputError extends Error {}
export declare class Output {
  #private;
  constructor(root: string);
  write(name: string, data: Uint8Array | string): void;
}
export default Output;
