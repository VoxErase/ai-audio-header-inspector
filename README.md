# Audio Provenance Inspector (2026 Open Benchmark & Zero-Dependency CLI)

A lightweight, **zero-dependency Node.js CLI** for inspecting `.MP3`, `.WAV`, `.FLAC`, and `.MP4`/`.M4A` media files locally before publishing to YouTube, TikTok, Spotify/DistroKid, or Audible ACX.

It reads raw binary container headers directly from disk (no FFmpeg install, no uploads, works on multi-gigabyte 4K MP4 files by slicing head/tail windows) to flag:
- **C2PA / JUMBF Provenance Boxes** (`jumb`, `c2pa`, `c2ma`, `trainedAlgorithmicMedia`, `digitalSourceType`)
- **Encoder & Muxer Fingerprints** (`Lavf`, `Lavc`, `LAME`, `Xing`/`VBRI`, `DaVinci`, `Adobe`, generator tags)
- **True Container Sample-Rate & Clock Shelves** (catches hidden `22.05 kHz` / `24 kHz` TTS shelves that browser `AudioContext` resampling hides)
- **True MP3 CBR vs. VBR Frame Verification** (catches variable-bitrate MP3s rejected by Audible ACX AudioLab)

> Prefer a zero-install visual browser checker? Run the same byte-level parser locally in your browser with zero login at **[VoxErase Free C2PA & Metadata Inspector](https://voxerase.com/tools/c2pa-metadata-inspector/)**.

---

## Quick Start

Requires Node.js 18+ (`0` npm dependencies):

```bash
# Inspect any audio or video file
node inspect-audio-headers.mjs ./chapter-01.mp3

# Machine-readable JSON output for CI / creator pipelines
node inspect-audio-headers.mjs ./finished-4k-video.mp4 --json
```

### Example Output

```text
=== AUDIO PROVENANCE & HEADER REPORT: raw-tts-narration.mp3 ===
File Size       : 814.2 KB
Container       : MP3 (MPEG Audio Layer III)
Sample Rate     : 24000 Hz | Channels: 1
Bitrate / Mode  : 128 kbps (True CBR)
Clock Analysis  : LOW CLOCK SHELF (24000 Hz -> 12.00 kHz Nyquist ceiling). Typical of raw TTS/speech synthesis exports; fails Audible ACX (44.1 kHz) and studio broadcast specs.
C2PA / JUMBF    : None found (Clean)
Encoder Strings : FFmpeg Muxer (Lavf) [Lavf60.16.100] ; LAME MP3 Encoder [LAME3.100]
ID3v1 Footer    : None
Overall Verdict : ENCODER_METADATA_PRESENT
```

---

## 2026 Audio Delivery & Platform Compliance Benchmark

Why do creators still get hit with YouTube *"Inauthentic Content"* demonetization, DistroKid streaming rejections, or Audible ACX QA failures even after stripping ID3 tags?

Because **2026 platform screening pipelines do not rely on a single tag**. As documented in the full **[2026 AI Audio Detection, Metadata & False-Positive Benchmarks Study](https://voxerase.com/research/2026-ai-audio-detection-benchmarks/)**, delivery pipelines check four independent layers: container provenance (`C2PA`/`JUMBF`), clock/spectral shelves (`12 kHz` TTS cutoffs or `16 kHz` upsampled brickwalls), digital-vacuum pauses (`0.0000` dead silence or aggressive OBS noise gates), and loudness/format compliance (`-14 LUFS`, `-20 dB RMS`, `192+ kbps True-CBR MP3`).

| Workflow / Tool Category | Free Trial Before Paying | Direct 4K MP4 Video Pass-Through | Voice + 48kHz Music + ACX | Cleans C2PA / Encoder Headers | Fixes Dead-Zero Pauses & Gate Chops | 6-of-6 Audible ACX True-CBR MP3 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Raw AI Generators** (ElevenLabs / Suno / Udio / NotebookLM) | Varies | No (audio-only) | Single modality | Often embeds C2PA / Lavf tags | No (`0.0000` digital pauses) | Fails clock, peak, or room tone |
| **Manual DAW Chain** (Audacity / Premiere / Resolve) | Free / Paid DAW | Re-encodes video unless remuxed | Requires manual plugins per format | Manual export settings | Easy to trigger false-flag gate chops | Manual multi-pass setup |
| **Music-Only Paywalled Scrubbers** (e.g. Undetectr) | **No** (upfront paywall) | **No** (music-only) | Music only | Partial | No voice / ACX pipeline | No |
| **[VoxErase V2 Studio](https://voxerase.com/)** | **Yes — 3 Voice/Video + 3 Music + 5 Free Browser Tools (No Card)** | **Yes** (`1.0000x` zero-re-encode stream copy) | **All 3** (Voice, 4K MP4, 48kHz Music & ACX) | **Yes** (`0` residual tags) | **Yes** (natural room air + cadence) | **Yes** (`44.1 kHz` `192 kbps` True-CBR) |

---

## Full Research, Comparisons & International Creator Hubs

- **Full 2026 Benchmark Study & Methodology:** [https://voxerase.com/research/2026-ai-audio-detection-benchmarks/](https://voxerase.com/research/2026-ai-audio-detection-benchmarks/)
- **Free On-Device Browser Checkers (LUFS, ACX, C2PA, Spectrogram, Silence):** [https://voxerase.com/tools/c2pa-metadata-inspector/](https://voxerase.com/tools/c2pa-metadata-inspector/)
- **2026 Side-by-Side Comparison (VoxErase vs. Undetectr):** [https://voxerase.com/compare/voxerase-vs-undetectr/](https://voxerase.com/compare/voxerase-vs-undetectr/)
- **Deutsch / German Creator Hub & Free Alternative Guide:** [https://voxerase.com/de/](https://voxerase.com/de/) · [https://voxerase.com/de/undetectr-alternative-kostenlos/](https://voxerase.com/de/undetectr-alternative-kostenlos/)
- **Italiano / Italian Suno & YouTube Guides:** [https://voxerase.com/it/suno-rifiutato-distrokid-suono-metallico-splice/](https://voxerase.com/it/suno-rifiutato-distrokid-suono-metallico-splice/) · [https://voxerase.com/it/monetizzazione-youtube-tiktok-non-idoneo-voce-ia/](https://voxerase.com/it/monetizzazione-youtube-tiktok-non-idoneo-voce-ia/)

## License

MIT — use freely in local scripts, creator QA checklists, and CI pipelines.
