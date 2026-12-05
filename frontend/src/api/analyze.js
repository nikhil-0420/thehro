import { ApiError, request, USE_MOCK } from './client.js';
import {
  MOCK_SCAM_LIKELY,
  MOCK_SUSPICIOUS,
  MOCK_UNCLEAR,
} from './mockData.js';

export const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_TEXT_CHARS = 5000;

const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const ALLOWED_AUDIO_TYPES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/webm',
  'audio/ogg',
];
const ALLOWED_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.mp3',
  '.wav',
  '.m4a',
  '.mp4',
  '.webm',
  '.ogg',
];

export function validateFileBeforeUpload(file) {
  if (!file) return null;
  if (file.size > MAX_FILE_BYTES) {
    return new ApiError(
      'This file is larger than 8 MB. Please choose a smaller screenshot or recording.',
      413,
      'FILE_TOO_LARGE'
    );
  }
  const lowerName = (file.name || '').toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime =
    ALLOWED_IMAGE_TYPES.includes(file.type) ||
    ALLOWED_AUDIO_TYPES.includes(file.type) ||
    file.type === 'video/webm' ||
    file.type === 'video/mp4';

  if (!hasAllowedExt && !hasAllowedMime) {
    return new ApiError(
      'This file type is not supported. Please upload a PNG, JPEG, WebP screenshot or an MP3, WAV, M4A, WebM, OGG audio clip.',
      415,
      'UNSUPPORTED_TYPE'
    );
  }
  return null;
}

/**
 * Analyze a message, screenshot, or audio recording.
 * @param {object} params
 * @param {string} [params.text]
 * @param {File} [params.file]
 * @param {'message'|'on_call'} [params.context='message']
 * @param {'scam_likely'|'suspicious'|'unclear'|'network_error'|'rate_limited'} [params.mockScenario]
 */
export async function analyzeInput({
  text = '',
  file = null,
  context = 'message',
  mockScenario = null,
}) {
  const trimmedText = text.trim();

  if (!trimmedText && !file) {
    throw new ApiError(
      'Please paste a message or upload a screenshot or voice note first.',
      400,
      'BAD_REQUEST'
    );
  }

  if (trimmedText.length > MAX_TEXT_CHARS) {
    throw new ApiError(
      `The message is too long. Please keep it under ${MAX_TEXT_CHARS} characters.`,
      400,
      'BAD_REQUEST'
    );
  }

  if (file) {
    const fileError = validateFileBeforeUpload(file);
    if (fileError) {
      throw fileError;
    }
  }

  if (USE_MOCK) {
    return runMockAnalyze({ text: trimmedText, file, mockScenario });
  }

  const formData = new FormData();
  if (trimmedText) {
    formData.append('text', trimmedText);
  }
  if (file) {
    formData.append('file', file);
  }
  if (context) {
    formData.append('context', context);
  }

  return request('/api/analyze', {
    method: 'POST',
    body: formData,
  });
}

async function runMockAnalyze({ text, file, mockScenario }) {
  await new Promise((resolve) => setTimeout(resolve, 900));

  const lower = text.toLowerCase();

  if (mockScenario === 'network_error' || lower.includes('__mock_network__')) {
    throw new ApiError(
      'Could not reach the server. Please check your internet connection and try again.',
      0,
      'NETWORK_ERROR'
    );
  }

  if (mockScenario === 'rate_limited' || lower.includes('__mock_429__')) {
    throw new ApiError(
      'Too many checks in a short time. Please wait a minute and try again.',
      429,
      'RATE_LIMITED'
    );
  }

  if (mockScenario === 'suspicious') {
    return {
      ...MOCK_SUSPICIOUS,
      input_text: text || MOCK_SUSPICIOUS.input_text,
    };
  }

  if (mockScenario === 'unclear') {
    return {
      ...MOCK_UNCLEAR,
      input_text: text || MOCK_UNCLEAR.input_text,
    };
  }

  if (mockScenario === 'scam_likely') {
    return {
      ...MOCK_SCAM_LIKELY,
      input_text: text || MOCK_SCAM_LIKELY.input_text,
    };
  }

  // Heuristic routing for free-text mock testing
  if (file) {
    const isAudio = file.type.startsWith('audio/') || /\.(mp3|wav|m4a|ogg)$/i.test(file.name);
    return {
      ...MOCK_SCAM_LIKELY,
      input_source: isAudio ? 'audio' : 'image',
      input_text: isAudio
        ? 'Transcript from your voice note: This is CBI. You are under digital arrest, stay on video and do not tell anyone.'
        : 'Text read from your screenshot: This is CBI. A parcel in your name has drugs. You are under digital arrest, stay on video and do not tell anyone.',
    };
  }

  if (
    lower.includes('registration fee') ||
    lower.includes('liking videos') ||
    lower.includes('job') ||
    lower.includes('earn rs')
  ) {
    return {
      ...MOCK_SUSPICIOUS,
      input_text: text,
    };
  }

  if (
    lower.includes('cbi') ||
    lower.includes('digital arrest') ||
    lower.includes('do not tell') ||
    lower.includes('kyc') ||
    lower.includes('otp') ||
    lower.includes('parcel') ||
    lower.includes('hospital') ||
    lower.includes('upi') ||
    lower.includes('blocked')
  ) {
    return {
      ...MOCK_SCAM_LIKELY,
      input_text: text,
    };
  }

  return {
    ...MOCK_UNCLEAR,
    input_text: text,
  };
}
