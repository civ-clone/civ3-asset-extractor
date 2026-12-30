export declare class Reader {
  #private;
  constructor(bytes: Uint8Array, kind: string);
  need(end: number): void;
  uint8(offset: number): number;
  uint16(offset: number): number;
  uint32(offset: number): number;
  bytes(offset: number, length: number): Uint8Array;
}
export default Reader;
