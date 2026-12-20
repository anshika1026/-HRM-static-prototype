const encoder = new TextEncoder();
const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index++) {
    let value = index;
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    table[index] = value >>> 0;
  }
  return table;
})();
function crc32(bytes: Uint8Array) {
  let value = 0xffffffff;
  for (const byte of bytes) value = (value >>> 8) ^ crcTable[(value ^ byte) & 0xff]!;
  return (value ^ 0xffffffff) >>> 0;
}
function header(signature: number, size: number) {
  const bytes = new Uint8Array(size);
  new DataView(bytes.buffer).setUint32(0, signature, true);
  return new DataView(bytes.buffer);
}
function concatenate(parts: Uint8Array[]) {
  const output = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) { output.set(part, offset); offset += part.length; }
  return output;
}
export function createStoredZip(files: Array<{ name: string; data: Uint8Array }>): Blob {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let localOffset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const checksum = crc32(file.data);
    const local = header(0x04034b50, 30);
    local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true); local.setUint16(8, 0, true);
    local.setUint32(14, checksum, true); local.setUint32(18, file.data.length, true); local.setUint32(22, file.data.length, true); local.setUint16(26, name.length, true);
    const localHeader = new Uint8Array(local.buffer);
    localParts.push(localHeader, name, file.data);
    const central = header(0x02014b50, 46);
    central.setUint16(4, 0x0314, true); central.setUint16(6, 20, true); central.setUint16(8, 0x0800, true); central.setUint16(10, 0, true);
    central.setUint32(16, checksum, true); central.setUint32(20, file.data.length, true); central.setUint32(24, file.data.length, true); central.setUint16(28, name.length, true); central.setUint32(38, 0, true); central.setUint32(42, localOffset, true);
    centralParts.push(new Uint8Array(central.buffer), name);
    localOffset += localHeader.length + name.length + file.data.length;
  }
  const localData = concatenate(localParts);
  const directory = concatenate(centralParts);
  const end = header(0x06054b50, 22);
  end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, directory.length, true); end.setUint32(16, localData.length, true);
  return new Blob([localData, directory, new Uint8Array(end.buffer)], { type: 'application/zip' });
}
