// Copyright (c) Meta Platforms, Inc. and affiliates.
interface SavedCuePosition {
  line: LineAndPositionSetting;
  lineAlign: LineAlignSetting;
  snapToLines: boolean;
}

export function layOutCues(video: HTMLVideoElement, bar: HTMLDivElement): () => void {
  const view = video.ownerDocument.defaultView as (Window & typeof globalThis) | null;
  const Cue = view?.VTTCue;
  const tracks = video.textTracks;
  if (
    tracks == null ||
    typeof tracks.addEventListener !== 'function' ||
    !Cue
  ) {
    return () => {};
  }
  const saved = new Map<VTTCue, SavedCuePosition>();
  const watched = new Set<TextTrack>();
  const watchedElements = new Set<HTMLTrackElement>();
  const apply = () => {
    // A track's cues arrive with its element's load event, which no
    // text track event reports while the media is paused.
    for (const element of video.querySelectorAll('track')) {
      if (!watchedElements.has(element)) {
        watchedElements.add(element);
        element.addEventListener('load', apply);
      }
    }
    const height = video.clientHeight;
    if (height <= 0) {
      return;
    }
    // Layout offsets ignore the bar's hide transform, so the line holds
    // still while the bar fades in and out.
    const inset = height - (bar.offsetTop + bar.offsetHeight);
    const clearance = height - bar.offsetTop + inset;
    const line = Math.min(Math.max((1 - clearance / height) * 100, 0), 100);
    for (let index = 0; index < tracks.length; index++) {
      const track = tracks[index];
      if (track == null) {
        continue;
      }
      if (!watched.has(track)) {
        watched.add(track);
        track.addEventListener('cuechange', apply);
      }
      const cues = track.mode === 'disabled' ? null : track.cues;
      for (
        let cueIndex = 0;
        cues != null && cueIndex < cues.length;
        cueIndex++
      ) {
        const cue = cues[cueIndex];
        if (!(cue instanceof Cue)) {
          continue;
        }
        const original = saved.get(cue) ?? {
          line: cue.line,
          lineAlign: cue.lineAlign,
          snapToLines: cue.snapToLines,
        };
        if (original.line !== 'auto') {
          continue;
        }
        saved.set(cue, original);
        cue.snapToLines = false;
        cue.lineAlign = 'end';
        cue.line = line;
      }
    }
  };
  apply();
  tracks.addEventListener('change', apply);
  tracks.addEventListener('addtrack', apply);
  const observer = view?.ResizeObserver ? new view.ResizeObserver(apply) : null;
  observer?.observe(video);
  observer?.observe(bar);
  return () => {
    observer?.disconnect();
    tracks.removeEventListener('change', apply);
    tracks.removeEventListener('addtrack', apply);
    for (const track of watched) {
      track.removeEventListener('cuechange', apply);
    }
    for (const element of watchedElements) {
      element.removeEventListener('load', apply);
    }
    for (const [cue, original] of saved) {
      cue.snapToLines = original.snapToLines;
      cue.lineAlign = original.lineAlign;
      cue.line = original.line;
    }
  };
}
