declare module "archiver" {
  import type { Writable } from "node:stream";

  export class ZipArchive {
    constructor(options?: { zlib?: { level?: number } });
    pipe(stream: Writable): Writable;
    file(path: string, options: { name: string }): this;
    finalize(): Promise<void>;
    on(event: "error", listener: (error: Error) => void): this;
  }
}
