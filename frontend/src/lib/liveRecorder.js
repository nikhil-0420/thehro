const MIME_CANDIDATES = [
  { mimeType: 'audio/webm;codecs=opus', filename: 'chunk.webm' },
  { mimeType: 'audio/webm', filename: 'chunk.webm' },
  { mimeType: 'audio/mp4', filename: 'chunk.m4a' },
  { mimeType: 'audio/ogg;codecs=opus', filename: 'chunk.ogg' },
];

export const SEGMENT_DURATION_MS = 10_000;
export const MIN_CHUNK_BYTES = 2048;

export function isLiveRecordingSupported() {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof window.MediaRecorder !== 'undefined'
  );
}

export function pickSupportedMimeType() {
  if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') {
    return null;
  }
  if (typeof window.MediaRecorder.isTypeSupported !== 'function') {
    return { mimeType: '', filename: 'chunk.webm' };
  }
  for (const candidate of MIME_CANDIDATES) {
    if (window.MediaRecorder.isTypeSupported(candidate.mimeType)) {
      return candidate;
    }
  }
  return { mimeType: '', filename: 'chunk.webm' };
}

/**
 * Starts a microphone session that records standalone 10-second segments.
 * Each segment stops its MediaRecorder and immediately starts a new one on the same stream
 * so every emitted File is a complete standalone audio file.
 *
 * @param {object} options
 * @param {(file: File) => void} options.onSegment
 * @param {(err: Error) => void} [options.onError]
 * @returns {Promise<{ stop: () => void }>}
 */
export async function startLiveRecorder({ onSegment, onError }) {
  if (!isLiveRecordingSupported()) {
    throw new Error('Microphone recording is not supported on this browser.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const chosen = pickSupportedMimeType();

  let stopped = false;
  let activeRecorder = null;
  let segmentTimer = null;

  const stopStreamTracks = () => {
    for (const track of stream.getTracks()) {
      try {
        track.stop();
      } catch {
        // Ignore track stop errors
      }
    }
  };

  const spawnRecorder = () => {
    if (stopped) return;

    let recorder;
    try {
      recorder = chosen?.mimeType
        ? new MediaRecorder(stream, { mimeType: chosen.mimeType })
        : new MediaRecorder(stream);
    } catch (err) {
      stopStreamTracks();
      onError?.(err instanceof Error ? err : new Error('Failed to start recorder.'));
      return;
    }

    activeRecorder = recorder;
    const parts = [];

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        parts.push(event.data);
      }
    };

    recorder.onstop = () => {
      const mime = recorder.mimeType || chosen?.mimeType || 'audio/webm';
      const blob = new Blob(parts, { type: mime });
      if (!stopped && blob.size >= MIN_CHUNK_BYTES) {
        const filename = chosen?.filename || 'chunk.webm';
        const file = new File([blob], filename, { type: mime });
        onSegment(file);
      }
      if (!stopped) {
        spawnRecorder();
      }
    };

    recorder.onerror = () => {
      // Errors on individual segments are non-fatal unless stream ended
    };

    try {
      recorder.start(1000);
    } catch (err) {
      stopStreamTracks();
      onError?.(err instanceof Error ? err : new Error('Failed to record audio.'));
      return;
    }

    segmentTimer = setTimeout(() => {
      if (stopped) return;
      if (recorder.state === 'recording') {
        try {
          recorder.stop();
        } catch {
          // If stop fails, still attempt next segment
          spawnRecorder();
        }
      } else {
        spawnRecorder();
      }
    }, SEGMENT_DURATION_MS);
  };

  spawnRecorder();

  return {
    stop() {
      if (stopped) return;
      stopped = true;
      if (segmentTimer) {
        clearTimeout(segmentTimer);
        segmentTimer = null;
      }
      if (activeRecorder && activeRecorder.state === 'recording') {
        try {
          activeRecorder.stop();
        } catch {
          // Ignore stop errors
        }
      }
      activeRecorder = null;
      stopStreamTracks();
    },
  };
}
