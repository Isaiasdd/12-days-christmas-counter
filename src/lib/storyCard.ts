import { TOTAL_ROUNDS, type WorkoutMetrics } from '../data/christmasWorkout';
import type { LocalWorkoutSession } from '../types/christmas';
import { formatClockTime, formatDuration } from './time';

export type StoryBackgroundId =
  | 'fundo_1'
  | 'fundo_2'
  | 'fundo_3'
  | 'fundo_4'
  | 'fundo_5'
  | 'fundo_6';

export interface StoryBackgroundOption {
  id: StoryBackgroundId;
  label: string;
  imageSrc: string;
  thumbSrc: string;
}

export const STORY_BACKGROUNDS: readonly StoryBackgroundOption[] = [
  {
    id: 'fundo_1',
    label: 'Trenó do Bode',
    imageSrc: './backgrounds/fundo_1.jpg',
    thumbSrc: './backgrounds/fundo_1_thumb.jpg',
  },
  {
    id: 'fundo_2',
    label: 'Cabana do Box',
    imageSrc: './backgrounds/fundo_2.jpg',
    thumbSrc: './backgrounds/fundo_2_thumb.jpg',
  },
  {
    id: 'fundo_3',
    label: 'Amanhecer',
    imageSrc: './backgrounds/fundo_3.jpg',
    thumbSrc: './backgrounds/fundo_3_thumb.jpg',
  },
  {
    id: 'fundo_4',
    label: 'Bode Noel',
    imageSrc: './backgrounds/fundo_4.jpg',
    thumbSrc: './backgrounds/fundo_4_thumb.jpg',
  },
  {
    id: 'fundo_5',
    label: 'Bola de Natal',
    imageSrc: './backgrounds/fundo_5.jpg',
    thumbSrc: './backgrounds/fundo_5_thumb.jpg',
  },
  {
    id: 'fundo_6',
    label: 'Árvore Iluminada',
    imageSrc: './backgrounds/fundo_6.jpg',
    thumbSrc: './backgrounds/fundo_6_thumb.jpg',
  },
] as const;

interface LayoutSpec {
  align: 'center' | 'left';
  zoneX: number;
  zoneW: number;
  eyebrowY: number;
  headlineY: number;
  headlineSize: number;
  stackedHeadline?: boolean;
  dividerY: number | null;
  dividerCrimsonDot?: boolean;
  nameY: number;
  nameSize: number;
  timeLabelY: number;
  timeValueY: number;
  timeFontSize: number;
  timeMetaY: number;
  statsRuleY: number;
  statValueY: number;
  statLabelY: number;
  statValueSize: number;
  statLabelSize: number;
  accentColor: string;
}

/**
 * Borderless editorial layouts calibrated pixel-by-pixel to the dark emerald
 * negative space of each 9:16 Echo Box artwork (1080x1920).
 * No heavy rectangles — typography floats directly over the artwork with
 * crisp drop shadows and delicate golden hairlines.
 */
const LAYOUT_SPECS: Record<StoryBackgroundId, LayoutSpec> = {
  // fundo_1: Sleigh & moon above (ends y~600), kettlebell & plyo box below (starts y~1235)
  fundo_1: {
    align: 'center',
    zoneX: 90,
    zoneW: 900,
    eyebrowY: 656,
    headlineY: 744,
    headlineSize: 98,
    dividerY: 766,
    nameY: 830,
    nameSize: 54,
    timeLabelY: 890,
    timeValueY: 1020,
    timeFontSize: 158,
    timeMetaY: 1064,
    statsRuleY: 1094,
    statValueY: 1168,
    statLabelY: 1202,
    statValueSize: 68,
    statLabelSize: 22,
    accentColor: '#F5C518',
  },
  // fundo_2: Framed inside wooden cabin posts (x~118..962), below lantern/rings, above red scarf (y~1100)
  fundo_2: {
    align: 'center',
    zoneX: 118,
    zoneW: 844,
    eyebrowY: 572,
    headlineY: 650,
    headlineSize: 90,
    dividerY: 670,
    nameY: 726,
    nameSize: 48,
    timeLabelY: 778,
    timeValueY: 896,
    timeFontSize: 142,
    timeMetaY: 936,
    statsRuleY: 964,
    statValueY: 1034,
    statLabelY: 1066,
    statValueSize: 62,
    statLabelSize: 21,
    accentColor: '#F5C518',
  },
  // fundo_3: Spacious golden sunrise mountains above (ends y~505), snow props below (starts y~1240)
  fundo_3: {
    align: 'center',
    zoneX: 90,
    zoneW: 900,
    eyebrowY: 586,
    headlineY: 684,
    headlineSize: 106,
    dividerY: 708,
    nameY: 780,
    nameSize: 58,
    timeLabelY: 852,
    timeValueY: 996,
    timeFontSize: 174,
    timeMetaY: 1044,
    statsRuleY: 1082,
    statValueY: 1164,
    statLabelY: 1202,
    statValueSize: 74,
    statLabelSize: 23,
    accentColor: '#FFD030',
  },
  // fundo_4: Heroic Santa Goat above (ends y~590), plyo box & bumper plate below (starts y~1115)
  fundo_4: {
    align: 'center',
    zoneX: 92,
    zoneW: 896,
    eyebrowY: 624,
    headlineY: 702,
    headlineSize: 88,
    dividerY: null,
    nameY: 758,
    nameSize: 48,
    timeLabelY: 810,
    timeValueY: 928,
    timeFontSize: 142,
    timeMetaY: 966,
    statsRuleY: 994,
    statValueY: 1060,
    statLabelY: 1092,
    statValueSize: 60,
    statLabelSize: 21,
    accentColor: '#F5C518',
  },
  // fundo_5: Red Echo Box ornament top-right (ends y~490), lantern & candy cane below (starts y~1155)
  fundo_5: {
    align: 'center',
    zoneX: 90,
    zoneW: 900,
    eyebrowY: 532,
    headlineY: 626,
    headlineSize: 102,
    dividerY: 650,
    dividerCrimsonDot: true,
    nameY: 722,
    nameSize: 56,
    timeLabelY: 790,
    timeValueY: 930,
    timeFontSize: 168,
    timeMetaY: 976,
    statsRuleY: 1012,
    statValueY: 1092,
    statLabelY: 1128,
    statValueSize: 72,
    statLabelSize: 23,
    accentColor: '#F5C518',
  },
  // fundo_6: Glowing Christmas Tree runs down the right (x~665..1040) -> bespoke left-aligned floating typography!
  fundo_6: {
    align: 'left',
    zoneX: 74,
    zoneW: 586,
    eyebrowY: 632,
    headlineY: 722,
    headlineSize: 96,
    stackedHeadline: true,
    dividerY: 830,
    nameY: 896,
    nameSize: 46,
    timeLabelY: 964,
    timeValueY: 1090,
    timeFontSize: 150,
    timeMetaY: 1134,
    statsRuleY: 1168,
    statValueY: 1244,
    statLabelY: 1278,
    statValueSize: 62,
    statLabelSize: 20,
    accentColor: '#F5C518',
  },
};

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

function loadImage(src: string): Promise<HTMLImageElement | null> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageCache.delete(src);
      resolve(null);
    };
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  baseSize: number,
  minSize: number,
  weight: number,
  fontFamily: string,
) {
  let size = baseSize;
  ctx.font = `${weight} ${size}px ${fontFamily}`;
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${fontFamily}`;
  }
  ctx.fillText(text, x, y, maxWidth);
}

export async function generateChristmasStoryBlob(
  session: LocalWorkoutSession,
  metrics: WorkoutMetrics,
  backgroundId: StoryBackgroundId = 'fundo_1',
): Promise<Blob> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback font if unavailable
    }
  }

  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível gerar a imagem do Story.');
  }

  const bgOption =
    STORY_BACKGROUNDS.find((b) => b.id === backgroundId) ?? STORY_BACKGROUNDS[0];
  const layout = LAYOUT_SPECS[bgOption.id];

  const displayFont = '"Barlow Condensed", system-ui, sans-serif';
  const sansFont = '"Plus Jakarta Sans", system-ui, sans-serif';

  const bgImg = await loadImage(bgOption.imageSrc);

  // 1. Background Artwork (exact 9:16 cover fit — already includes outer gold frame, Echo Box logo & bottom banner)
  ctx.fillStyle = '#071412';
  ctx.fillRect(0, 0, width, height);

  if (bgImg) {
    const scale = Math.max(width / bgImg.width, height / bgImg.height);
    const drawW = bgImg.width * scale;
    const drawH = bgImg.height * scale;
    const offsetX = (width - drawW) / 2;
    const offsetY = (height - drawH) / 2;
    ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);
  }

  const isLeft = layout.align === 'left';
  const anchorX = isLeft ? layout.zoneX : layout.zoneX + layout.zoneW / 2;
  const centerX = layout.zoneX + layout.zoneW / 2;

  // Soft invisible radial contrast whisper behind typography (zero visible box/edges)
  const midY = (layout.eyebrowY + layout.statLabelY) / 2;
  const scrimRadius = isLeft ? 420 : 520;
  const softGlow = ctx.createRadialGradient(centerX, midY, 40, centerX, midY, scrimRadius);
  softGlow.addColorStop(0, 'rgba(3, 11, 9, 0.42)');
  softGlow.addColorStop(0.7, 'rgba(3, 11, 9, 0.18)');
  softGlow.addColorStop(1, 'rgba(3, 11, 9, 0)');
  ctx.fillStyle = softGlow;
  ctx.fillRect(0, layout.eyebrowY - 120, width, layout.statLabelY - layout.eyebrowY + 240);

  // 2. Title Block (Eyebrow + Headline + Accent Rule + Athlete Name)
  ctx.textAlign = isLeft ? 'left' : 'center';

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.88)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;

  ctx.fillStyle = layout.accentColor;
  ctx.font = `800 ${isLeft ? 28 : 30}px ${sansFont}`;
  ctx.fillText('12 DAYS OF CHRISTMAS', anchorX, layout.eyebrowY);

  ctx.fillStyle = '#FAFAFA';
  ctx.font = `800 ${layout.headlineSize}px ${displayFont}`;
  if (layout.stackedHeadline) {
    ctx.fillText(metrics.allDone ? 'ÁRVORE' : 'TREINO', anchorX, layout.headlineY);
    ctx.fillStyle = layout.accentColor;
    ctx.fillText(metrics.allDone ? 'CONCLUÍDA!' : 'FINALIZADO!', anchorX, layout.headlineY + 86);
  } else {
    ctx.fillText(
      metrics.allDone ? 'ÁRVORE CONCLUÍDA!' : 'TREINO FINALIZADO!',
      anchorX,
      layout.headlineY,
    );
  }
  ctx.restore();

  // Optional Gold Accent Rule
  if (layout.dividerY !== null) {
    const divW = isLeft ? 156 : 220;
    const divX = isLeft ? layout.zoneX : centerX - divW / 2;
    drawRoundedRect(ctx, divX, layout.dividerY, divW, 6, 3);
    ctx.fillStyle = layout.accentColor;
    ctx.fill();

    if (layout.dividerCrimsonDot && !isLeft) {
      ctx.beginPath();
      ctx.arc(centerX, layout.dividerY + 3, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = layout.accentColor;
      ctx.stroke();
    }
  }

  // Athlete Name
  const displayName =
    session.athleteName.length > 28
      ? `${session.athleteName.slice(0, 27)}…`
      : session.athleteName;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.88)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = layout.stackedHeadline ? '#FAFAFA' : layout.accentColor;
  drawFittedText(
    ctx,
    displayName,
    anchorX,
    layout.nameY,
    layout.zoneW,
    layout.nameSize,
    30,
    800,
    sansFont,
  );
  ctx.restore();

  // 3. Borderless Hero Official WOD Time
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.88)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 5;

  ctx.fillStyle = '#D4D4D8';
  ctx.font = `700 ${isLeft ? 24 : 26}px ${sansFont}`;
  ctx.fillText('TEMPO OFICIAL DO WOD', anchorX, layout.timeLabelY);

  // Subtle warm gold glow behind the big WOD clock digits
  ctx.shadowColor = 'rgba(245, 197, 24, 0.28)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = layout.accentColor;
  ctx.font = `800 ${layout.timeFontSize}px ${displayFont}`;
  ctx.fillText(formatDuration(session.elapsedMs, true), anchorX, layout.timeValueY);

  const dateFormatted = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(session.finishedAt ?? session.startedAt));

  const timeRange = `Início ${formatClockTime(session.startedAt)}${
    session.finishedAt ? `  •  Fim ${formatClockTime(session.finishedAt)}` : ''
  }  •  ${dateFormatted}`;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.88)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#D4D4D8';
  drawFittedText(
    ctx,
    timeRange,
    anchorX,
    layout.timeMetaY,
    layout.zoneW,
    isLeft ? 22 : 25,
    18,
    600,
    sansFont,
  );
  ctx.restore();

  // 4. Delicate Horizontal Hairline + 3 Borderless Floating Stat Columns
  const ruleGrad = ctx.createLinearGradient(
    layout.zoneX,
    layout.statsRuleY,
    layout.zoneX + layout.zoneW,
    layout.statsRuleY,
  );
  if (isLeft) {
    ruleGrad.addColorStop(0, 'rgba(245, 197, 24, 0.65)');
    ruleGrad.addColorStop(0.75, 'rgba(245, 197, 24, 0.35)');
    ruleGrad.addColorStop(1, 'rgba(245, 197, 24, 0)');
  } else {
    ruleGrad.addColorStop(0, 'rgba(245, 197, 24, 0)');
    ruleGrad.addColorStop(0.18, 'rgba(245, 197, 24, 0.55)');
    ruleGrad.addColorStop(0.82, 'rgba(245, 197, 24, 0.55)');
    ruleGrad.addColorStop(1, 'rgba(245, 197, 24, 0)');
  }
  ctx.fillStyle = ruleGrad;
  ctx.fillRect(layout.zoneX, layout.statsRuleY, layout.zoneW, 2);

  const colW = layout.zoneW / 3;
  const stats = [
    {
      value: String(metrics.completedReps),
      label: isLeft ? 'REPS' : 'REPETIÇÕES',
      color: '#FAFAFA',
    },
    {
      value: `${metrics.completedRounds}/${TOTAL_ROUNDS}`,
      label: 'ROUNDS',
      color: '#FAFAFA',
    },
    {
      value: `${metrics.progressPercent}%`,
      label: isLeft ? 'FEITO' : 'CONCLUÍDO',
      color: metrics.allDone ? '#34D399' : '#F5C518',
    },
  ];

  stats.forEach((stat, idx) => {
    const colStart = layout.zoneX + idx * colW;
    const colAnchorX = isLeft ? colStart + (idx === 0 ? 0 : 18) : colStart + colW / 2;

    // Subtle vertical gold hairline between stat columns (no boxes!)
    if (idx > 0) {
      const sepX = Math.round(colStart);
      const sepTop = layout.statsRuleY + 22;
      const sepH = layout.statLabelY - sepTop + 4;
      ctx.fillStyle = 'rgba(245, 197, 24, 0.32)';
      ctx.fillRect(sepX, sepTop, 2, sepH);
    }

    ctx.save();
    ctx.textAlign = isLeft ? 'left' : 'center';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 3;

    ctx.fillStyle = stat.color;
    ctx.font = `800 ${layout.statValueSize}px ${displayFont}`;
    ctx.fillText(stat.value, colAnchorX, layout.statValueY);

    ctx.fillStyle = '#D4D4D8';
    ctx.font = `700 ${layout.statLabelSize}px ${sansFont}`;
    ctx.fillText(stat.label, colAnchorX, layout.statLabelY);
    ctx.restore();
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Falha ao exportar imagem PNG do Story.'));
      }
    }, 'image/png');
  });
}

export function downloadStoryBlob(
  blob: Blob,
  athleteName: string,
  backgroundId?: StoryBackgroundId,
): void {
  const safeSlug = athleteName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const bgSuffix = backgroundId ? `-${backgroundId}` : '';
  const filename = `echo-box-arvore-2026-${safeSlug || 'story'}${bgSuffix}.png`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
