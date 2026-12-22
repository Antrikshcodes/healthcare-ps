import { Worker } from "node:worker_threads";
import { resolve } from "node:path";
export async function validPdf(file: Blob, expectedSize: number) {
  if (
    file.type.split(";")[0] !== "application/pdf" ||
    file.size !== expectedSize ||
    file.size < 32 ||
    file.size > 20 * 1024 * 1024
  )
    return false;
  const bytes = new Uint8Array(await file.arrayBuffer());
  return new Promise<boolean>((done) => {
    const worker = new Worker(
      resolve(process.cwd(), "scripts/validate-pdf.mjs"),
      {
        workerData: bytes,
        transferList: [bytes.buffer],
        resourceLimits: { maxOldGenerationSizeMb: 192 },
        stdout: true,
        stderr: true,
      },
    );
    const timer = setTimeout(() => finish(false), 10000);
    function finish(valid: boolean) {
      clearTimeout(timer);
      done(valid);
      void worker.terminate();
    }
    worker.once("message", (value) => finish(value === true));
    worker.once("error", () => finish(false));
    worker.once("exit", () => {
      clearTimeout(timer);
      done(false);
    });
  });
}
