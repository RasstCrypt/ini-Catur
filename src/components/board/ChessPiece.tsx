import type { Color, PieceType } from '../../engine/rules';
import { resolvePieceSet } from '../../features/shopInventory';
import type { PieceSetType, PieceSkinPalette } from '../../features/shopInventory';

interface ChessPieceProps {
  type: PieceType;
  color: Color;
  skin?: PieceSkinPalette;
  pieceSet?: PieceSetType;
  className?: string;
}

type PieceStyleFamily = 'standard' | 'merida' | 'staunty' | 'spatial' | 'maestro';

interface PieceRenderProfile {
  family: PieceStyleFamily;
  strokeWidth: number;
  detailWidth: number;
  lineJoin: 'round' | 'miter';
}

const PIECE_SET_PROFILES: Record<PieceSetType, PieceRenderProfile> = {
  standard: { family: 'standard', strokeWidth: 1.45, detailWidth: 1.1, lineJoin: 'round' },
  merida: { family: 'merida', strokeWidth: 1.5, detailWidth: 1.2, lineJoin: 'round' },
  alpha: { family: 'spatial', strokeWidth: 1.45, detailWidth: 1.15, lineJoin: 'miter' },
  maestro: { family: 'maestro', strokeWidth: 1.5, detailWidth: 1.25, lineJoin: 'round' },
  california: { family: 'merida', strokeWidth: 1.6, detailWidth: 1.2, lineJoin: 'round' },
  staunty: { family: 'staunty', strokeWidth: 1.7, detailWidth: 1.25, lineJoin: 'round' },
  cardinal: { family: 'maestro', strokeWidth: 1.55, detailWidth: 1.2, lineJoin: 'round' },
  gioco: { family: 'maestro', strokeWidth: 1.45, detailWidth: 1.15, lineJoin: 'round' },
  governor: { family: 'staunty', strokeWidth: 1.65, detailWidth: 1.2, lineJoin: 'round' },
  dubrovny: { family: 'staunty', strokeWidth: 1.75, detailWidth: 1.3, lineJoin: 'round' },
  fresca: { family: 'merida', strokeWidth: 1.4, detailWidth: 1.1, lineJoin: 'round' },
  tatiana: { family: 'merida', strokeWidth: 1.45, detailWidth: 1.15, lineJoin: 'round' },
  kosal: { family: 'spatial', strokeWidth: 1.55, detailWidth: 1.2, lineJoin: 'miter' },
  spatial: { family: 'spatial', strokeWidth: 1.5, detailWidth: 1.15, lineJoin: 'miter' },
};

interface PieceGeometryProps {
  type: PieceType;
  isWhite: boolean;
  fill: string;
  stroke: string;
  detailStroke: string;
  profile: PieceRenderProfile;
}

function renderClassicPiece({
  type,
  isWhite,
  fill,
  stroke,
  detailStroke,
  profile,
}: PieceGeometryProps) {
  const { strokeWidth, detailWidth, lineJoin } = profile;

  if (type === 'p') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin={lineJoin}>
        <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" />
        {profile.family === 'merida' && (
          <path d="M16.5 26.2h12" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
        )}
      </g>
    );
  }

  if (type === 'r') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin={lineJoin}>
        <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
        <path d="M34 14l-3 3H14l-3-3" />
        <path d="M31 17v12.5H14V17" />
        <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
        <path d="M11 14h23" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
        {!isWhite && (
          <>
            <path d="M14 17h17" fill="none" stroke={detailStroke} strokeWidth={1} />
            <path d="M14 29.5h17" fill="none" stroke={detailStroke} strokeWidth={1} />
            <path d="M12.5 32h20" fill="none" stroke={detailStroke} strokeWidth={1} />
          </>
        )}
      </g>
    );
  }

  if (type === 'n') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin={lineJoin}>
        <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
        <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
        <circle cx="15" cy="15.5" r="0.9" fill={detailStroke} stroke="none" />
        <path d="M10.5 28.5c-.5 0-.8.5-.6.9" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
        {!isWhite && (
          <path
            d="M24 11.5c6.5 1.8 11 7.5 11.2 24.5"
            fill="none"
            stroke={detailStroke}
            strokeWidth={detailWidth}
          />
        )}
      </g>
    );
  }

  if (type === 'b') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin={lineJoin}>
        <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
        <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
        <circle cx="22.5" cy="8" r="2.3" />
        <path
          d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5"
          fill="none"
          stroke={detailStroke}
          strokeWidth={detailWidth}
        />
      </g>
    );
  }

  if (type === 'q') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin={lineJoin}>
        <circle cx="6" cy="12" r="2.4" />
        <circle cx="14" cy="9" r="2.4" />
        <circle cx="22.5" cy="8" r="2.4" />
        <circle cx="31" cy="9" r="2.4" />
        <circle cx="39" cy="12" r="2.4" />
        <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
        <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
        <path
          d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0"
          fill="none"
          stroke={detailStroke}
          strokeWidth={detailWidth}
        />
      </g>
    );
  }

  return (
    <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin={lineJoin}>
      <path d="M22.5 11.63V6M20 8h5" fill="none" stroke={stroke} strokeWidth={strokeWidth + 0.1} />
      <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
      <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
      <path
        d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0"
        fill="none"
        stroke={detailStroke}
        strokeWidth={detailWidth}
      />
    </g>
  );
}

function renderStauntyPiece({
  type,
  isWhite,
  fill,
  stroke,
  detailStroke,
  profile,
}: PieceGeometryProps) {
  const { strokeWidth, detailWidth } = profile;

  if (type === 'p') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 39.5h27v-3.2c0-2.6-3.2-5.4-7.2-6.8 1.5-1.2 2.4-3 2.4-5.1 0-2.1-.9-4-2.4-5.2 1.1-1 1.8-2.4 1.8-4 0-3.2-2.7-5.8-6.1-5.8s-6.1 2.6-6.1 5.8c0 1.6.7 3 1.8 4-1.5 1.2-2.4 3.1-2.4 5.2 0 2.1.9 3.9 2.4 5.1-4 1.4-7.2 4.2-7.2 6.8v3.2z" />
        <path d="M14.5 26h16M11.5 36.2h22" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  if (type === 'r') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path d="M7.5 39.5h30v-3.5h-30v3.5z" />
        <path d="M10.5 36l2-3h20l2 3h-24z" />
        <path d="M12.5 33V16.5L10 14V8.5h4.5V11h5V8.5h6V11h5V8.5H35V14l-2.5 2.5V33h-20z" />
        <path d="M10.5 14h24M12.5 16.5h20M12.5 32.5h20" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
        {!isWhite && (
          <path d="M14.5 22h16M14.5 27h16" fill="none" stroke={detailStroke} strokeWidth={1} />
        )}
      </g>
    );
  }

  if (type === 'n') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path d="M8.5 39.5h28v-3.5h-28v3.5z" />
        <path d="M12.5 36c.5-8 8.5-7 7.5-18.5-4.5 3-7.5 6-10.5 5.5-2.5-.5-3-3-1.5-5.5 2-3.5 5.5-8 7.5-9.5L16 5.5l4 2.5 3-2.5.8 3c8.8 1.5 14.2 8.8 13.7 27.5h-25z" />
        <circle cx="15.5" cy="14" r="1.05" fill={detailStroke} stroke="none" />
        <path d="M23.5 11.5c5.5 2.2 9.5 8 10 21.5" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
        <path d="M11 36h23" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  if (type === 'b') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 37c3.5-1 10.5.6 14.5-1.8 4 2.4 11 .8 14.5 1.8 0 0 1.4.6 2.5 2-.6.9-1.7 1-2.8.5-3.4-.9-10.2.5-14.2-.9-4 1.4-10.8 0-14.2.9-1.1.5-2.2.4-2.8-.5 1.1-1.4 2.5-2 2.5-2z" />
        <path d="M13.5 33c3 2.6 15 2.6 18 0 .8-1.4.4-2.6.4-2.6-3-2-3.2-4.2-3.2-4.2 6.2-2.2 5.8-11.8-6.2-15.8-12 4-12.4 13.6-6.2 15.8 0 0-.2 2.2-3.2 4.2 0 0-.4 1.2.4 2.6z" />
        <circle cx="22.5" cy="7.8" r="2.5" />
        <path d="M16 26.5h13M14 30.2h17M22.5 15.5v5.5M19.8 18.2h5.4" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  if (type === 'q') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="6.5" cy="12.5" r="2.3" />
        <circle cx="14" cy="9.2" r="2.3" />
        <circle cx="22.5" cy="8" r="2.5" />
        <circle cx="31" cy="9.2" r="2.3" />
        <circle cx="38.5" cy="12.5" r="2.3" />
        <path d="M8.5 27c8.8-1.6 19.2-1.6 28 0l2.5-12.5-7.5 10.5L31 11.5l-5.3 13-3.2-14-3.2 14L14 11.5 13.5 25 6 14.5 8.5 27z" />
        <path d="M8.5 27c0 2.5 1.8 3 2.5 5 1 2 0 4.5-1 5.5 6.5 1.5 18.5 1.5 25 0-1-1-2-3.5-1-5.5.7-2 2.5-2.5 2.5-5-8.8-1.6-19.2-1.6-28 0z" />
        <path d="M11 31.2c4-1 19-1 23 0M10.5 34.8c6.5-1 17.5-1 24 0" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  return (
    <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M22.5 11.5V5.5M19.5 8h6" fill="none" stroke={stroke} strokeWidth={strokeWidth + 0.35} />
      <path d="M22.5 25s4.8-7 3.2-10.5c0 0-1-2.6-3.2-2.6s-3.2 2.6-3.2 2.6c-1.6 3.5 3.2 10.5 3.2 10.5" />
      <path d="M10.5 37.5c6 3.5 18 3.5 24 0v-7.2s9-4.4 6-10.6c-4-6.4-14-3.2-18 4.3V27v-3c-4-7.5-14-10.7-18-4.3-3 6.2 6 10.6 6 10.6v7.2z" />
      <path d="M10.5 30.2c6-2.8 18-2.8 24 0M10.5 33.8c6-2.8 18-2.8 24 0M10.5 37.2c6-2.8 18-2.8 24 0" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
    </g>
  );
}

function renderSpatialPiece({
  type,
  fill,
  stroke,
  detailStroke,
  profile,
}: PieceGeometryProps) {
  const { strokeWidth, detailWidth } = profile;

  if (type === 'p') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="miter">
        <polygon points="22.5,8 27,13 22.5,18 18,13" />
        <polygon points="18.5,18 26.5,18 28.5,25 16.5,25" />
        <polygon points="16.5,25 28.5,25 34.5,39 10.5,39" />
        <path d="M22.5 18v21M14.5 31h16" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  if (type === 'r') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="miter">
        <polygon points="9.5,39 35.5,39 33,34.5 12,34.5" />
        <polygon points="13.5,34.5 31.5,34.5 30,17 15,17" />
        <polygon points="10.5,14 15,17 30,17 34.5,14 34.5,8.5 30,8.5 30,11.5 25,11.5 25,8.5 20,8.5 20,11.5 15,11.5 15,8.5 10.5,8.5" />
        <path d="M12.5 14h20M15 30.5h15M22.5 17v13.5" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  if (type === 'n') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="miter">
        <polygon points="10.5,39 36.5,39 35,21 28,11 23,7 20.5,10 15.5,9.5 14,13 7,21.5 9.5,26 17.5,24 14.5,31.5" />
        <polygon points="15.5,14 17.5,15.5 15.5,17 13.5,15.5" fill={detailStroke} stroke="none" />
        <path d="M24 11.5L31.5 23L31 35.5M11.5 35.5h23" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  if (type === 'b') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="miter">
        <polygon points="22.5,5.5 25.2,8.2 22.5,10.9 19.8,8.2" />
        <polygon points="22.5,11 30.5,20 27.5,29 17.5,29 14.5,20" />
        <polygon points="15,29 30,29 33,34 12,34" />
        <polygon points="8.5,39 14,35 22.5,36.8 31,35 36.5,39 22.5,37.8" />
        <path d="M19.5 17.5l6 6M25.5 17.5l-6 6M16.5 29h12" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  if (type === 'q') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="miter">
        <polygon points="22.5,6 24.5,8.5 22.5,11 20.5,8.5" />
        <polygon points="12.5,7.5 14.2,9.5 12.5,11.5 10.8,9.5" />
        <polygon points="32.5,7.5 34.2,9.5 32.5,11.5 30.8,9.5" />
        <polygon points="6,11.5 13,22 14,12 19,22 22.5,11.5 26,22 31,12 32,22 39,11.5 34,29 11,29" />
        <polygon points="11,29 34,29 36,38.5 9,38.5" />
        <path d="M11.5 32.5h22M10.5 35.8h24" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  return (
    <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="miter">
      <path d="M22.5 11.5V5.5M19.5 8.2h6" fill="none" stroke={stroke} strokeWidth={strokeWidth + 0.2} />
      <polygon points="22.5,11.5 27,17 22.5,24.5 18,17" />
      <polygon points="11,38 34,38 35.5,30 40.5,20.5 32.5,15.5 22.5,24.5 12.5,15.5 4.5,20.5 9.5,30" />
      <path d="M10.5 30.5L22.5 27L34.5 30.5M11 34.5h23" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
    </g>
  );
}

function renderMaestroPiece({
  type,
  isWhite,
  fill,
  stroke,
  detailStroke,
  profile,
}: PieceGeometryProps) {
  const { strokeWidth, detailWidth } = profile;

  if (type === 'p') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path d="M22.5 8.5c-2.1 0-3.8 1.7-3.8 3.8 0 1 .4 1.9 1 2.6-2 1-3.3 3-3.3 5.2 0 1.8.8 3.4 2.1 4.4-2.8 1.6-6.5 6.2-6.5 12.5h21c0-6.3-3.7-10.9-6.5-12.5 1.3-1 2.1-2.6 2.1-4.4 0-2.2-1.3-4.2-3.3-5.2.6-.7 1-1.6 1-2.6 0-2.1-1.7-3.8-3.8-3.8z" />
        <path d="M10.5 39.5h24v-2.5h-24v2.5z" />
        <path d="M17.2 24.5h10.6M13.5 35.2h18" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  if (type === 'r') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9.5 39.5h26v-3h-26v3zM12 36.5l1.5-3.2h18l1.5 3.2H12z" />
        <path d="M14.5 33.3V17l-3-3.2V8.5h3.8v2.6h4.5V8.5h5.4v2.6h4.5V8.5h3.8v5.3l-3 3.2v16.3h-16z" />
        <path d="M11.8 13.8h21.4M14.5 17h16M14.5 30.5h16" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
        {!isWhite && (
          <path d="M15 21.5h15M15 26h15" fill="none" stroke={detailStroke} strokeWidth={1} />
        )}
      </g>
    );
  }

  if (type === 'n') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 39.5h26v-3H10v3z" />
        <path d="M22.5 8.5c10 1.2 15.2 8.2 14.5 28H14c0-8.5 9.5-7 7.8-20.2-3.5 2.4-6.2 6.8-8.8 7.8-2.4.9-3.4 3.1-5.2 2.7-.8-.2.2-1.8-.8-2.2-.8-.3-2.5 1-3-1.4-.4-2 5.2-11.2 6.2-12.5 1.3-1.6 1.5-3 1.4-4 1.2-.5 3.2 2.2 3.2 2.2h1.8s.9-2.2 2.7-3.1c.9 0 1 2.7 1 2.7z" />
        <circle cx="14.6" cy="14.5" r="0.9" fill={detailStroke} stroke="none" />
        <path d="M23.5 11.2c6.2 1.8 10.4 7.4 10.8 22.8M12 36.5h22" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  if (type === 'b') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9.5 36.5c3.3-1 9.8.4 13-2 3.2 2.4 9.7 1 13 2 0 0 1.4.5 2.6 1.8-.6.9-1.5.9-2.7.5-3.2-.9-9.7.4-12.9-1-3.2 1.4-9.7.1-12.9 1-1.2.4-2.1.4-2.7-.5 1.2-1.3 2.6-1.8 2.6-1.8z" />
        <path d="M15.2 32.5c2.6 2.3 12 2.3 14.6 0 .4-1.4 0-2.2 0-2.2 0-2.2-2.2-3.8-2.2-3.8 5-1.5 5.4-11.2-5.1-15.6-10.5 4.4-10.1 14.1-5.1 15.6 0 0-2.2 1.6-2.2 3.8 0 0-.4.8 0 2.2z" />
        <circle cx="22.5" cy="7.5" r="2.2" />
        <path d="M17.2 26.2h10.6M15.2 29.8h14.6M22.5 14.8v6M19.5 17.8h6" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  if (type === 'q') {
    return (
      <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="6" cy="11.5" r="2.1" />
        <circle cx="13.8" cy="8.5" r="2.1" />
        <circle cx="22.5" cy="7.2" r="2.3" />
        <circle cx="31.2" cy="8.5" r="2.1" />
        <circle cx="39" cy="11.5" r="2.1" />
        <path d="M9.5 26.5c8.4-1.5 17.6-1.5 26 0L38 13.5l-7.2 11.2L30.5 10.5l-5.1 13.8-2.9-14.6-2.9 14.6-5.1-13.8-.3 14.2L7 13.5l2.5 13z" />
        <path d="M9.5 26.5c0 2 1.4 2.3 2.2 4 .8 1.5.7 2 .3 3.5-1.3 1-1.3 2.2-1.3 2.2-1.2 1.2.6 2.3.6 2.3 6.2 1.2 16.2 1.2 22.4 0 0 0 1.8-1.1.6-2.3 0 0 0-1.2-1.3-2.2-.4-1.5-.5-2 .3-3.5.8-1.7 2.2-2 2.2-4-8.4-1.5-17.6-1.5-26 0z" />
        <path d="M11.8 30.2c3.5-1 17.9-1 21.4 0M11.6 33.8c6.2-1 15.6-1 21.8 0" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
      </g>
    );
  }

  return (
    <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M22.5 11.4V5.2M19.8 7.8h5.4" fill="none" stroke={stroke} strokeWidth={strokeWidth + 0.2} />
      <path d="M22.5 24.8s4.2-7.2 2.8-10.3c0 0-.9-2.5-2.8-2.5s-2.8 2.5-2.8 2.5c-1.4 3.1 2.8 10.3 2.8 10.3" />
      <path d="M11.5 37.5c5.8 3.2 16.2 3.2 22 0v-7.2s8.5-4.4 5.8-10.4c-3.8-6.4-13-3.5-16.8 3.9V27v-3.2c-3.8-7.4-13-10.3-16.8-3.9-2.7 6 5.8 10.4 5.8 10.4v7.2z" />
      <path d="M11.8 30.2c5.5-2.8 15.9-2.8 21.4 0M11.8 33.8c5.5-2.8 15.9-2.8 21.4 0M11.8 37.2c5.5-2.8 15.9-2.8 21.4 0" fill="none" stroke={detailStroke} strokeWidth={detailWidth} />
    </g>
  );
}

export function ChessPiece({
  type,
  color,
  skin,
  pieceSet,
  className = 'w-[84%] h-[84%]',
}: ChessPieceProps) {
  const isWhite = color === 'w';
  const fill = isWhite ? skin?.whiteFill ?? '#F9F6F0' : skin?.blackFill ?? '#21252B';
  const stroke = isWhite ? skin?.whiteStroke ?? '#1D2127' : skin?.blackStroke ?? '#111418';
  const detailStroke = isWhite
    ? skin?.whiteDetail ?? '#1D2127'
    : skin?.blackDetail ?? '#D5DAE0';

  const activePieceSet = pieceSet ?? resolvePieceSet(skin);
  const profile = PIECE_SET_PROFILES[activePieceSet];
  const geometryProps: PieceGeometryProps = {
    type,
    isWhite,
    fill,
    stroke,
    detailStroke,
    profile,
  };

  return (
    <svg
      viewBox="0 0 45 45"
      data-piece-set={activePieceSet}
      className={`${className} select-none pointer-events-none drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.38)]`}
      aria-hidden="true"
    >
      {profile.family === 'staunty' && renderStauntyPiece(geometryProps)}
      {profile.family === 'spatial' && renderSpatialPiece(geometryProps)}
      {profile.family === 'maestro' && renderMaestroPiece(geometryProps)}
      {(profile.family === 'merida' || profile.family === 'standard') &&
        renderClassicPiece(geometryProps)}
    </svg>
  );
}
