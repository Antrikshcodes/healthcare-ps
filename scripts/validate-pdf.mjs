import { parentPort, workerData } from "node:worker_threads";
import { PDFDocument, PDFDict, PDFName, PDFRawStream } from "pdf-lib";

// Parse untrusted input outside the request event loop. Return only a verdict.
async function validate(bytes) {
  const data = Buffer.from(bytes);
  if (
    !/^%PDF-(?:1\.[0-7]|2\.0)[\r\n]/.test(
      data.subarray(0, 10).toString("latin1"),
    )
  )
    return false;
  const trailer = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(
    data.subarray(-2048).toString("latin1"),
  );
  if (!trailer) return false;
  const offset = Number(trailer[1]);
  if (!(offset > 0 && offset < data.length)) return false;
  const section = data.subarray(offset, offset + 1024).toString("latin1");
  if (
    !/^xref\s/.test(section) &&
    !(/^\d+\s+\d+\s+obj\b/.test(section) && /\/Type\s*\/XRef\b/.test(section))
  )
    return false;
  const doc = await PDFDocument.load(bytes, {
    throwOnInvalidObject: true,
    updateMetadata: false,
  });
  const count = doc.getPageCount();
  if (
    doc.isEncrypted ||
    count < 1 ||
    count > 500 ||
    doc.getPages().length !== count
  )
    return false;
  const unsafe = new Set([
    "JS",
    "JavaScript",
    "Launch",
    "EmbeddedFiles",
    "EmbeddedFile",
    "RichMedia",
    "XFA",
    "SubmitForm",
    "ImportData",
  ]);
  for (const [, object] of doc.context.enumerateIndirectObjects()) {
    const dict = object instanceof PDFRawStream ? object.dict : object;
    if (
      dict instanceof PDFDict &&
      dict
        .entries()
        .some(
          ([key, value]) =>
            unsafe.has(key.decodeText()) ||
            (value instanceof PDFName && unsafe.has(value.decodeText())),
        )
    )
      return false;
  }
  return doc.getPages().every((page) => {
    const { width, height } = page.getSize();
    return [width, height].every(
      (n) => Number.isFinite(n) && n > 0 && n <= 14400,
    );
  });
}
try {
  parentPort.postMessage(await validate(workerData));
} catch {
  parentPort.postMessage(false);
}
