export interface ExtractedWaveform {
  hasAudio: boolean;
  peaks: number[];
  durationSeconds: number;
  sampleRate: number;
  reason?: string;
}

export async function extractRealAudioWaveform(
  source: File | Blob | string,
  barCount = 128
): Promise<ExtractedWaveform> {
  if (typeof window === "undefined") {
    return {
      hasAudio: false,
      peaks: [],
      durationSeconds: 0,
      sampleRate: 0,
      reason: "Audio decoding requires a browser environment.",
    };
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioCtx) {
    return {
      hasAudio: false,
      peaks: [],
      durationSeconds: 0,
      sampleRate: 0,
      reason: "Web Audio API is unavailable in this browser.",
    };
  }

  const ctx = new AudioCtx();

  try {
    const arrayBuffer =
      typeof source === "string"
        ? await fetch(source).then((res) => {
            if (!res.ok) throw new Error("Failed to fetch video audio");
            return res.arrayBuffer();
          })
        : await source.arrayBuffer();

    let audioBuffer: AudioBuffer;
    try {
      audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    } catch {
      return {
        hasAudio: false,
        peaks: [],
        durationSeconds: 0,
        sampleRate: 0,
        reason: "No decodable audio track was found in this video.",
      };
    }

    const totalSamples = audioBuffer.length;
    if (totalSamples === 0) {
      return {
        hasAudio: false,
        peaks: [],
        durationSeconds: audioBuffer.duration,
        sampleRate: audioBuffer.sampleRate,
        reason: "The audio track is empty.",
      };
    }

    const channels = audioBuffer.numberOfChannels;
    const channelDataList = Array.from({ length: channels }, (_, i) =>
      audioBuffer.getChannelData(i)
    );

    const safeBars = Math.max(24, Math.min(240, barCount));
    const samplesPerBar = Math.max(1, Math.floor(totalSamples / safeBars));
    const rawPeaks: number[] = [];
    let maxAmplitude = 0;

    for (let bar = 0; bar < safeBars; bar++) {
      const start = bar * samplesPerBar;
      const end =
        bar === safeBars - 1
          ? totalSamples
          : Math.min(totalSamples, start + samplesPerBar);

      let sumSquares = 0;
      let count = 0;

      // Subsample step for fast decoding on long 60s clips without losing accuracy
      const stride = Math.max(1, Math.floor((end - start) / 256));
      for (let idx = start; idx < end; idx += stride) {
        let mono = 0;
        for (let ch = 0; ch < channels; ch++) {
          mono += channelDataList[ch][idx] ?? 0;
        }
        mono /= channels;
        sumSquares += mono * mono;
        count += 1;
      }

      const rms = count > 0 ? Math.sqrt(sumSquares / count) : 0;
      rawPeaks.push(rms);
      if (rms > maxAmplitude) maxAmplitude = rms;
    }

    if (maxAmplitude < 0.0008) {
      return {
        hasAudio: false,
        peaks: [],
        durationSeconds: audioBuffer.duration,
        sampleRate: audioBuffer.sampleRate,
        reason: "Audio track appears silent (no audible signal detected).",
      };
    }

    const normalized = rawPeaks.map((val) =>
      Math.max(0.04, Math.min(1, Number((val / maxAmplitude).toFixed(3))))
    );

    return {
      hasAudio: true,
      peaks: normalized,
      durationSeconds: audioBuffer.duration,
      sampleRate: audioBuffer.sampleRate,
    };
  } finally {
    await ctx.close().catch(() => undefined);
  }
}
