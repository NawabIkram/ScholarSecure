const MAX_BYTES = 5 * 1024 * 1024;
const MAX_BASE64_LENGTH = Math.ceil(MAX_BYTES / 3) * 4;
const SIGNATURES = {
  pdf: Buffer.from('%PDF-'),
  doc: Buffer.from('d0cf11e0a1b11ae1', 'hex'),
  docx: Buffer.from('504b0304', 'hex'),
};

export function parseDocument(document) {
  if (!document || typeof document.name !== 'string' || typeof document.base64 !== 'string') {
    throw new Error('Select a valid supporting document.');
  }
  const name = document.name;
  const extension = name.match(/\.([a-z]+)$/i)?.[1].toLowerCase();
  const signature = Object.hasOwn(SIGNATURES, extension) ? SIGNATURES[extension] : null;
  if (!signature || name.length > 120 || /[\\/\x00-\x1f\x7f]/.test(name)) {
    throw new Error('Use a valid PDF, DOC or DOCX file name of up to 120 characters.');
  }
  const { base64 } = document;
  if (base64.length > MAX_BASE64_LENGTH) {
    throw new Error('The supporting document must be 5 MB or smaller.');
  }

  const data = Buffer.from(base64, 'base64');
  if (data.length > MAX_BYTES) {
    throw new Error('The supporting document must be 5 MB or smaller.');
  }
  if (!data.length || data.toString('base64') !== base64 ||
      !data.subarray(0, signature.length).equals(signature) ||
      (extension === 'docx' && (!data.includes('[Content_Types].xml') || !data.includes('word/document.xml')))) {
    throw new Error('The supporting document does not match its file type.');
  }

  return { name, data };
}
