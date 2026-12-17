import styled from 'styled-components';

import { Box } from '@strapi/design-system';

import type { TLayoutStyle } from '../../utils/library';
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

const STYLES: Record<TLayoutStyle, { bg: string; head?: string; title: string; serif?: boolean }> =
  {
    clean: { bg: '#f3f4f6', title: '#111827' },
    bold: { bg: '#f3f4f6', head: '#0f172a', title: '#111827' },
    editorial: { bg: '#f5f2ec', title: '#1c1917', serif: true },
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

/** A drawn picture of a layout, for templates whose HTML isn't installed */
const DrawnThumbnail = ({ layout, accent }: { layout: TLayoutStyle; accent: string }) => {
  const style = STYLES[layout];
  return (
    <Frame
      aria-hidden
      style={{ background: style.bg, display: 'flex', justifyContent: 'center', paddingTop: 22 }}
    >
      <div
        style={{
          width: 150,
          height: 220,
          background: layout === 'editorial' ? '#fffdf9' : '#ffffff',
          borderRadius: 4,
          boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
          overflow: 'hidden',
        }}
      >
        {style.head && <div style={{ height: 44, background: style.head }} />}
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 7 }}>
          {!style.head && (
            <div style={{ width: 12, height: 12, borderRadius: 3, background: accent }} />
          )}
          <Line width="78%" height={style.serif ? 9 : 7} color={style.title} />
          <Line width="100%" />
          <Line width="92%" />
          <Line width="66%" />
          <div style={{ height: 4 }} />
          <Line width="100%" color="#f3f4f6" height={22} />
          <div
            style={{ width: 54, height: 13, borderRadius: 3, background: accent, marginTop: 4 }}
          />
        </div>
      </div>
    </Frame>
  );
};

export { DrawnThumbnail, LiveThumbnail };
