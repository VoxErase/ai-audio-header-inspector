#!/usr/bin/env node
/**
 * inspect-audio-headers.mjs
 * -------------------------
 * Zero-dependency binary audio/video header & provenance inspector for
 * MP3, WAV, FLAC, and MP4/M4A files.
 *
 * Inspects raw file bytes locally (no network calls, no FFmpeg required):
 *  1. True container header sample rate, channel count, and MP3 CBR vs VBR framing
 *  2. C2PA / JUMBF provenance boxes (jumb, c2pa, c2ma, trainedAlgorithmicMedia)
 *  3. Encoder / muxer signatures (Lavf, Lavc, LAME, Xing, VBRI, DaVinci, Adobe, etc.)
 *  4. Sample-rate Nyquist bandwidth shelf warning (e.g. 22.05 / 24 kHz speech clocks)
 *
 * Usage:
 *   node inspect-audio-headers.mjs path/to/file.mp3
 *   node inspect-audio-headers.mjs path/to/video.mp4 --json
 */

import fs from 'node:fs';
import path from 'node:path';

const MP3_BITRATES_V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const MP3_BITRATES_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
const MP3_SR_TABLE = {
  3: [44100, 48000, 32000], // MPEG 1
  2: [22050, 24000, 16000], // MPEG 2
  0: [11025, 12000, 8000],  // MPEG 2.5
};

const KNOWN_C2PA_MARKERS = [
  'jumb',
  'c2pa',
  'c2ma',
  'c2cs',
  'c2as',
  'urn:c2pa',
  'c2pa.assertions',
  'c2pa.actions',
  'trainedAlgorithmicMedia',
  'compositeWithTrainedAlgorithmicMedia',
  'digitalSourceType',
  'Content Credentials',
];

const KNOWN_ENCODER_PATTERNS = [
  { label: 'FFmpeg Muxer (Lavf)', re: /Lavf[0-9.]{0,12}/g },
  { label: 'FFmpeg Codec (Lavc)', re: /Lavc[0-9.]{0,12}/g },
  { label: 'LAME MP3 Encoder', re: /LAME[0-9.a-zA-Z]{0,12}/g },
  { label: 'VBR Info Header (Xing/VBRI)', re: /\b(?:Xing|Info|VBRI)\b/g },
  { label: 'Adobe / Audition / Premiere', re: /Adobe(?: Audition| Premiere| Media Encoder)?/gi },
  { label: 'DaVinci Resolve / Fairlight', re: /DaVinci|Blackmagic/gi },
  { label: 'Apple CoreAudio / iTunes', re: /iTun(?:SMPB|NORM|PGAP)|com\.apple\.quicktime/g },
  { label: 'Generator / AI Tool Tag', re: /\b(?:ElevenLabs|Suno|Udio|OpenAI|PlayHT|Murf|Cartesia|NotebookLM|CapCut|HeyGen)\b/gi },
];

function readWindowedBytes(filePath) {
  const stat = fs.statSync(filePath);
  const size = stat.size;
  const maxSlice = 512 * 1024; // 512 KB head + 512 KB tail keeps huge 4K MP4 scans instant
  const fd = fs.openSync(filePath, 'r');
  try {
    if (size <= maxSlice * 2) {
      const full = Buffer.alloc(size);
      fs.readSync(fd, full, 0, size, 0);
      return { size, head: full, tail: Buffer.alloc(0) };
    }
    const head = Buffer.alloc(maxSlice);
    const tail = Buffer.alloc(maxSlice);
    fs.readSync(fd, head, 0, maxSlice, 0);
    fs.readSync(fd, tail, 0, maxSlice, size - maxSlice);
    return { size, head, tail };
  } finally {
    fs.closeSync(fd);
  }
}

function parseWavHeader(buf) {
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    return null;
  }
  let offset = 12;
  let sampleRate = null;
  let channels = null;
  let bitDepth = null;
  const chunks = [];
  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const len = buf.readUInt32LE(offset + 4);
    chunks.push(id);
    if (id === 'fmt ' && offset + 24 <= buf.length) {
      channels = buf.readUInt16LE(offset + 10);
      sampleRate = buf.readUInt32LE(offset + 12);
      bitDepth = buf.readUInt16LE(offset + 22);
    }
    offset += 8 + len + (len % 2);
    if (len === 0 && id !== 'JUNK') break;
  }
  return {
    container: 'WAV (RIFF/PCM)',
    sampleRateHz: sampleRate,
    channels,
    bitDepth,
    bitrateMode: 'Uncompressed PCM',
    chunksFound: Array.from(new Set(chunks)),
  };
}

function parseFlacHeader(buf) {
  if (buf.length < 42 || buf.toString('ascii', 0, 4) !== 'fLaC') return null;
  // STREAMINFO block starts at byte 8 (4-byte block header at 4..7)
  const b10 = buf[18];
  const b11 = buf[19];
  const b12 = buf[20];
  const sampleRate = (b10 << 12) | (b11 << 4) | ((b12 & 0xf0) >> 4);
  const channels = ((b12 & 0x0e) >> 1) + 1;
  const bitDepth = (((b12 & 0x01) << 4) | ((buf[21] & 0xf0) >> 4)) + 1;
  return {
    container: 'FLAC (Lossless)',
    sampleRateHz: sampleRate,
    channels,
    bitDepth,
    bitrateMode: 'Lossless Variable',
  };
}

function parseMp3Header(buf) {
  let offset = 0;
  let id3Version = null;
  if (buf.length >= 10 && buf.toString('ascii', 0, 3) === 'ID3') {
    id3Version = `ID3v2.${buf[3]}.${buf[4]}`;
    const synchsafe =
      ((buf[6] & 0x7f) << 21) |
      ((buf[7] & 0x7f) << 14) |
      ((buf[8] & 0x7f) << 7) |
      (buf[9] & 0x7f);
    offset = 10 + synchsafe;
  }

  // Scan up to 16 frames to distinguish True CBR vs VBR
  const bitrates = new Set();
  let sampleRate = null;
  let channels = null;
  let framesParsed = 0;
  let scanLimit = Math.min(buf.length - 4, offset + 262144);
  let pos = offset;

  while (pos < scanLimit && framesParsed < 24) {
    if (buf[pos] === 0xff && (buf[pos + 1] & 0xe0) === 0xe0) {
      const versionBits = (buf[pos + 1] >> 3) & 0x03;
      const layerBits = (buf[pos + 1] >> 1) & 0x03;
      const brIdx = (buf[pos + 2] >> 4) & 0x0f;
      const srIdx = (buf[pos + 2] >> 2) & 0x03;
      const pad = (buf[pos + 2] >> 1) & 0x01;
      const chMode = (buf[pos + 3] >> 6) & 0x03;

      if (versionBits !== 1 && layerBits === 1 && brIdx > 0 && brIdx < 15 && srIdx < 3) {
        const sr = MP3_SR_TABLE[versionBits]?.[srIdx];
        const br = versionBits === 3 ? MP3_BITRATES_V1_L3[brIdx] : MP3_BITRATES_V2_L3[brIdx];
        if (sr && br) {
          if (!sampleRate) sampleRate = sr;
          if (!channels) channels = chMode === 3 ? 1 : 2;
          bitrates.add(br);
          framesParsed++;
          const frameLen = Math.floor(((versionBits === 3 ? 144 : 72) * br * 1000) / sr) + pad;
          if (frameLen >= 24) {
            pos += frameLen;
            continue;
          }
        }
      }
    }
    pos++;
  }

  if (framesParsed === 0) return null;
  const brList = Array.from(bitrates).sort((a, b) => a - b);
  return {
    container: 'MP3 (MPEG Audio Layer III)',
    sampleRateHz: sampleRate,
    channels,
    bitrateKbps: brList.length === 1 ? brList[0] : `${brList[0]}–${brList[brList.length - 1]}`,
    bitrateMode: brList.length === 1 ? 'True CBR' : 'VBR (Variable Bitrate)',
    id3Header: id3Version || 'None (Clean)',
    framesInspected: framesParsed,
  };
}

function parseMp4Header(buf) {
  if (buf.length < 16 || buf.toString('ascii', 4, 8) !== 'ftyp') return null;
  const majorBrand = buf.toString('ascii', 8, 12).trim();
  // Quick scan for mp4a / esds audio sample rate box (stored as 16.16 fixed-point at offset +24 in mp4a)
  let sampleRate = null;
  const mp4aIdx = buf.indexOf(Buffer.from('mp4a'));
  if (mp4aIdx !== -1 && mp4aIdx + 28 <= buf.length) {
    const sr = buf.readUInt16BE(mp4aIdx + 24);
    if (sr >= 8000 && sr <= 96000) sampleRate = sr;
  }
  const hasUuidC2pa = buf.includes(Buffer.from('c2pa')) || buf.includes(Buffer.from('jumb'));
  return {
    container: `MP4 / ISO-BMFF (brand: ${majorBrand})`,
    sampleRateHz: sampleRate,
    channels: null,
    bitrateMode: 'ISO-BMFF Container (AAC/Opus/ALAC)',
    hasEmbeddedProvenanceAtom: hasUuidC2pa,
  };
}

function inspectFile(filePath) {
  const { size, head, tail } = readWindowedBytes(filePath);
  const format =
    parseWavHeader(head) ||
    parseFlacHeader(head) ||
    parseMp4Header(head) ||
    parseMp3Header(head) || {
      container: 'Unknown / Unrecognized Binary',
      sampleRateHz: null,
      channels: null,
      bitrateMode: 'Unknown',
    };

  const combinedLatin = head.toString('latin1') + '\n' + tail.toString('latin1');
  const c2paMarkers = KNOWN_C2PA_MARKERS.filter((m) => combinedLatin.includes(m));

  const encoderHits = [];
  for (const pat of KNOWN_ENCODER_PATTERNS) {
    const matches = combinedLatin.match(pat.re);
    if (matches && matches.length > 0) {
      encoderHits.push({
        category: pat.label,
        samples: Array.from(new Set(matches.map((s) => s.trim()))).slice(0, 5),
      });
    }
  }

  const hasId3v1Tail = tail.length >= 128 && tail.toString('ascii', tail.length - 128, tail.length - 125) === 'TAG';
  const sr = format.sampleRateHz;
  let clockAssessment = 'Sample rate not parsed from container header';
  if (sr) {
    const nyquistKhz = (sr / 2000).toFixed(2);
    if (sr <= 24000) {
      clockAssessment = `LOW CLOCK SHELF (${sr} Hz -> ${nyquistKhz} kHz Nyquist ceiling). Typical of raw TTS/speech synthesis exports; fails Audible ACX (44.1 kHz) and studio broadcast specs (44.1/48 kHz).`;
    } else if (sr === 44100) {
      clockAssessment = `Exact 44.1 kHz (${nyquistKhz} kHz Nyquist) — CD & Audible ACX compliant clock.`;
    } else if (sr >= 48000) {
      clockAssessment = `Studio 48+ kHz (${nyquistKhz} kHz Nyquist) — YouTube, TikTok, Spotify & 4K video broadcast clock.`;
    } else {
      clockAssessment = `${sr} Hz (${nyquistKhz} kHz Nyquist) — non-standard delivery clock.`;
    }
  }

  const verdict =
    c2paMarkers.length > 0
      ? 'PROVENANCE_TAGS_DETECTED'
      : encoderHits.length > 0 || hasId3v1Tail
        ? 'ENCODER_METADATA_PRESENT'
        : 'CLEAN_CONTAINER_HEADERS';

  return {
    file: path.basename(filePath),
    sizeBytes: size,
    verdict,
    format,
    clockAssessment,
    c2paMarkers,
    encoderHits,
    hasId3v1Tail,
  };
}

function main() {
  const args = process.argv.slice(2);
  const jsonMode = args.includes('--json');
  const fileArg = args.find((a) => !a.startsWith('--'));

  if (!fileArg || args.includes('--help') || args.includes('-h')) {
    console.log(`ai-audio-header-inspector (Zero-Dependency CLI)
Usage:
  node inspect-audio-headers.mjs <file.mp3|wav|flac|mp4|m4a> [--json]

Browser UI (no install required, 100% on-device):
  https://voxerase.com/tools/c2pa-metadata-inspector/
`);
    process.exit(args.includes('--help') || args.includes('-h') ? 0 : 1);
  }

  const resolved = path.resolve(fileArg);
  if (!fs.existsSync(resolved)) {
    console.error(`Error: File not found: ${resolved}`);
    process.exit(1);
  }

  const report = inspectFile(resolved);
  if (jsonMode) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log(`\n=== AUDIO PROVENANCE & HEADER REPORT: ${report.file} ===`);
  console.log(`File Size       : ${(report.sizeBytes / 1024).toFixed(1)} KB`);
  console.log(`Container       : ${report.format.container}`);
  console.log(`Sample Rate     : ${report.format.sampleRateHz ? `${report.format.sampleRateHz} Hz` : 'Unknown'} | Channels: ${report.format.channels ?? 'Unknown'}`);
  if (report.format.bitrateKbps) {
    console.log(`Bitrate / Mode  : ${report.format.bitrateKbps} kbps (${report.format.bitrateMode})`);
  }
  console.log(`Clock Analysis  : ${report.clockAssessment}`);
  console.log(`C2PA / JUMBF    : ${report.c2paMarkers.length ? report.c2paMarkers.join(', ') : 'None found (Clean)'}`);
  console.log(
    `Encoder Strings : ${
      report.encoderHits.length
        ? report.encoderHits.map((h) => `${h.category} [${h.samples.join(', ')}]`).join(' ; ')
        : 'None found (Clean)'
    }`
  );
  console.log(`ID3v1 Footer    : ${report.hasId3v1Tail ? 'Present (TAG)' : 'None'}`);
  console.log(`Overall Verdict : ${report.verdict}`);
  console.log(`\nNeed a visual 0–24 kHz spectrogram, LUFS meter, or 6-gate ACX check?`);
  console.log(`-> Free on-device browser tools: https://voxerase.com/tools/`);
  console.log(`-> 2026 Platform Benchmark Study: https://voxerase.com/research/2026-ai-audio-detection-benchmarks/\n`);
}

main();
