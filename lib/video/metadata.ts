export interface ClientVideoMetadata {
  durationSeconds: number;
  width: number;
  height: number;
}

export function readVideoMetadata(
  sourceUrl: string
): Promise<ClientVideoMetadata> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => {
      video.removeAttribute("src");
      video.load();
    };

    video.onloadedmetadata = () => {
      const durationSeconds = Number.isFinite(video.duration)
        ? video.duration
        : 0;
      const width = video.videoWidth || 0;
      const height = video.videoHeight || 0;
      cleanup();
      resolve({ durationSeconds, width, height });
    };

    video.onerror = () => {
      cleanup();
      reject(
        new Error(
          "Could not read video metadata. The file may be corrupted or use an unsupported codec."
        )
      );
    };

    video.src = sourceUrl;
  });
}

export async function extractSampleFrames(
  sourceUrl: string,
  timestamps: number[],
  maxWidth = 640
): Promise<Record<string, string>> {
  if (timestamps.length === 0) return {};

  const uniqueSorted = Array.from(
    new Set(timestamps.map((t) => Number(Math.max(0, t).toFixed(2))))
  ).sort((a, b) => a - b);

  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const results: Record<string, string> = {};

    let index = 0;
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeAttribute("src");
      video.load();
      resolve(results);
    };

    const timeoutId = window.setTimeout(finish, 12000);

    const seekNext = () => {
      if (index >= uniqueSorted.length) {
        window.clearTimeout(timeoutId);
        finish();
        return;
      }
      const target = Math.min(
        uniqueSorted[index],
        Math.max(0, (video.duration || 1) - 0.05)
      );
      video.currentTime = target;
    };

    video.onloadeddata = () => {
      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 480;
      const scale = vw > maxWidth ? maxWidth / vw : 1;
      canvas.width = Math.max(1, Math.round(vw * scale));
      canvas.height = Math.max(1, Math.round(vh * scale));
      seekNext();
    };

    video.onseeked = () => {
      const key = uniqueSorted[index].toFixed(2);
      if (ctx) {
        try {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          results[key] = canvas.toDataURL("image/jpeg", 0.86);
        } catch {
          // Canvas tainted or unreadable frame; omit rather than fabricate
        }
      }
      index += 1;
      seekNext();
    };

    video.onerror = () => {
      window.clearTimeout(timeoutId);
      finish();
    };

    video.src = sourceUrl;
  });
}
