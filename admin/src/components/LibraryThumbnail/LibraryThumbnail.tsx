import styled from 'styled-components';

import { Box } from '@strapi/design-system';

import { PreviewFrame } from '../PreviewFrame';

const WIDTH = 680;
const SCALE = 0.4;

const Frame = styled(Box)`
  position: relative;
  height: 210px;
  overflow: hidden;
  background: #f3f4f6;
`;

const Scaled = styled.div`
  position: absolute;
  top: 0;
  left: 50%;
  width: ${WIDTH}px;
  height: ${210 / SCALE}px;
  transform: translateX(-50%) scale(${SCALE});
  transform-origin: top center;
  pointer-events: none;
`;

/** A live, scaled-down rendering of a template */
const LiveThumbnail = ({ html }: { html?: string }) => (
  <Frame aria-hidden>
    <Scaled>
      {html && <PreviewFrame html={html} tabIndex={-1} title="" width={WIDTH} height="100%" />}
    </Scaled>
  </Frame>
);

type TLook = {
  page: string;
  card: string;
  border: string;
  radius: number;
  /** A header band: a colour, or `brand` for a gradient in the brand colour */
  head?: string;
  title: string;
  line: string;
  button?: string;
  buttonRadius: number;
  shadow?: string;
  serif?: boolean;
};

const LOOKS: Record<string, TLook> = {
  clean: {
    page: '#f3f4f6',
    card: '#ffffff',
    border: '#e5e7eb',
    radius: 4,
    title: '#111827',
    line: '#e5e7eb',
    buttonRadius: 3,
  },
  bold: {
    page: '#f3f4f6',
    card: '#ffffff',
    border: '#e5e7eb',
    radius: 4,
    head: '#0f172a',
    title: '#111827',
    line: '#e5e7eb',
    buttonRadius: 3,
  },
  modern: {
    page: '#eef0f5',
    card: '#ffffff',
    border: '#ffffff',
    radius: 12,
    head: 'brand',
    title: '#111827',
    line: '#e5e7eb',
    buttonRadius: 999,
  },
  editorial: {
    page: '#f5f2ec',
    card: '#fffdf9',
    border: '#e7e1d6',
    radius: 0,
    title: '#1c1917',
    line: '#e7e1d6',
    button: '#1c1917',
    buttonRadius: 0,
    serif: true,
  },
  pop: {
    page: 'soft',
    card: '#ffffff',
    border: '#111111',
    radius: 8,
    title: '#111111',
    line: '#e5e7eb',
    buttonRadius: 4,
    shadow: '3px 3px 0 #111111',
  },
  midnight: {
    page: '#0b0d14',
    card: '#131722',
    border: '#242a3a',
    radius: 6,
    title: '#f3f4f6',
    line: '#2a3142',
    buttonRadius: 3,
  },
};

const Line = ({
  width,
  color = '#e5e7eb',
  height = 5,
}: {
  width: string;
  color?: string;
  height?: number;
}) => <div style={{ width, height, borderRadius: 2, background: color }} />;

const soft = (accent: string) => `color-mix(in srgb, ${accent} 14%, #ffffff)`;
const gradient = (accent: string) =>
  `linear-gradient(135deg, ${accent}, color-mix(in srgb, ${accent} 62%, #0b1020))`;

/** A drawn picture of a design, for designs that aren't installed */
const DrawnThumbnail = ({ design, accent }: { design: string; accent: string }) => {
  const look = LOOKS[design] ?? LOOKS.clean;
  return (
    <Frame
      aria-hidden
      style={{
        background: look.page === 'soft' ? soft(accent) : look.page,
        display: 'flex',
        justifyContent: 'center',
        paddingTop: 22,
      }}
    >
      <div
        style={{
          width: 150,
          height: 220,
          background: look.card,
          border: `${look.shadow ? 2 : 1}px solid ${look.border}`,
          borderRadius: look.radius,
          boxShadow: look.shadow ?? '0 1px 3px rgba(0,0,0,0.12)',
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {look.head && (
          <div
            style={{
              height: 50,
              background: look.head === 'brand' ? gradient(accent) : look.head,
              padding: 12,
              boxSizing: 'border-box',
            }}
          >
            <Line width="70%" height={8} color="#ffffff" />
          </div>
        )}
        {design === 'midnight' && <div style={{ height: 2, background: accent }} />}
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 7 }}>
          {!look.head && <Line width="78%" height={look.serif ? 10 : 8} color={look.title} />}
          <Line width="100%" color={look.line} />
          <Line width="92%" color={look.line} />
          <Line width="66%" color={look.line} />
          <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                style={{
                  flex: 1,
                  height: 26,
                  borderRadius: Math.min(look.radius, 4),
                  background:
                    design === 'pop'
                      ? ['#ffe58f', '#b8f0d4', '#d6dcff'][index]
                      : design === 'midnight'
                        ? '#1b2030'
                        : look.page === '#f5f2ec'
                          ? '#f5f2ec'
                          : soft(accent),
                  border: design === 'pop' ? '1px solid #111111' : 'none',
                }}
              />
            ))}
          </div>
          <div
            style={{
              width: 56,
              height: 14,
              borderRadius: look.buttonRadius,
              background: look.button ?? accent,
              marginTop: 6,
              border: design === 'pop' ? '1px solid #111111' : 'none',
            }}
          />
        </div>
      </div>
    </Frame>
  );
};

/** A small square in a design's colours */
const Swatch = ({ colors, accent }: { colors: [string, string]; accent: string }) => {
  const [background, mark] = colors.map((color) => (color === 'brand' ? accent : color));
  return (
    <span
      aria-hidden
      style={{
        display: 'block',
        width: 22,
        height: 22,
        borderRadius: 6,
        background: colors[0] === 'brand' ? gradient(accent) : background,
        boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.12)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <span
        style={{
          position: 'absolute',
          left: 5,
          right: 5,
          bottom: 5,
          height: 4,
          borderRadius: 2,
          background: mark,
        }}
      />
    </span>
  );
};

export { DrawnThumbnail, LiveThumbnail, Swatch };
