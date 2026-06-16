import { BufferEncoding } from 'multer';

export interface ValidationResult {
  valid: boolean;
  error?: string;
  encoding?: BufferEncoding;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_EXTENSIONS = ['.txt'];
const SUPPORTED_ENCODINGS: BufferEncoding[] = ['utf-8', 'utf8', 'tis620', 'windows-874'];

export function validateFileExtension(filename: string): ValidationResult {
  const ext = filename.toLowerCase().slice(filename.lastIndexOf('.'));
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: `Invalid file type: ${ext}. Only .txt files are allowed.`,
    };
  }
  return { valid: true };
}

export function validateFileSize(size: number): ValidationResult {
  if (size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File too large: ${(size / 1024 / 1024).toFixed(2)} MB. Maximum allowed is 5 MB.`,
    };
  }
  if (size === 0) {
    return {
      valid: false,
      error: 'Empty file: file size is 0 bytes.',
    };
  }
  return { valid: true };
}

export function detectEncoding(buffer: Buffer): BufferEncoding {
  // Check for BOM
  if (buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    return 'utf-8';
  }

  // Check for Thai text patterns (TIS-620 or UTF-8 encoded Thai)
  // UTF-8 Thai: bytes start with 0xE0 0xA4-0xBF 0x80-0xBF
  let hasUtf8Thai = false;
  for (let i = 0; i < Math.min(buffer.length - 2, 1000); i++) {
    if (buffer[i] === 0xE0 && buffer[i+1] >= 0xA4 && buffer[i+1] <= 0xBF) {
      hasUtf8Thai = true;
      break;
    }
  }

  if (hasUtf8Thai) {
    return 'utf-8';
  }

  // Check for TIS-620 Thai markers (bytes in range 0xA1-0xFB)
  let hasThaiBytes = false;
  for (let i = 0; i < Math.min(buffer.length, 1000); i++) {
    const byte = buffer[i];
    if (byte >= 0xA1 && byte <= 0xFB) {
      hasThaiBytes = true;
      break;
    }
  }

  if (hasThaiBytes) {
    // Return utf-8 and let the caller handle fallback if it fails
    // (Node.js doesn't natively support tis620, so we'll decode manually if needed)
    return 'utf-8';
  }

  return 'utf-8';
}

export function validateAndReadFile(
  buffer: Buffer,
  filename: string
): ValidationResult & { content?: string } {
  // Validate extension
  const extResult = validateFileExtension(filename);
  if (!extResult.valid) return extResult;

  // Validate size
  const sizeResult = validateFileSize(buffer.length);
  if (!sizeResult.valid) return sizeResult;

  // Detect encoding
  const encoding = detectEncoding(buffer);

  try {
    const content = buffer.toString(encoding);
    if (!content.trim()) {
      return {
        valid: false,
        error: 'Empty file: file contains no content.',
        encoding,
      };
    }
    return { valid: true, encoding, content };
  } catch {
    // Fallback: try UTF-8 anyway
    try {
      const content = buffer.toString('utf-8');
      if (content.trim()) {
        return { valid: true, encoding: 'utf-8', content };
      }
    } catch {
      // continue
    }

    return {
      valid: false,
      error: `Failed to read file with encoding ${encoding}.`,
    };
  }
}
