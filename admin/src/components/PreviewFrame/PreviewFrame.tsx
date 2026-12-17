import type { IframeHTMLAttributes } from 'react';

type TProps = Omit<IframeHTMLAttributes<HTMLIFrameElement>, 'srcDoc' | 'sandbox'> & {
  html: string;
  /** Space around the email, in the email's own background colour, e.g. `16px 24px` */
  inset?: string;
};

/** Pads the email's body, so a frame narrower than the email doesn't run it edge to edge */
const withInset = (html: string, inset?: string) => {
  if (!inset) return html;
  const style = `<style>body{padding:${inset} !important;box-sizing:border-box}</style>`;
  return html.includes('</head>') ? html.replace('</head>', `${style}</head>`) : style + html;
};

/**
 * Shows rendered email HTML. The frame is sandboxed: scripts in a template or
 * its sample data don't run, and the page can't reach the admin. Links still
 * open in a new tab.
 */
const PreviewFrame = ({ html, inset, style, ...props }: TProps) => (
  <iframe
    {...props}
    srcDoc={withInset(html, inset)}
    sandbox="allow-popups allow-popups-to-escape-sandbox"
    referrerPolicy="no-referrer"
    style={{ border: 'none', ...style }}
  />
);

export { PreviewFrame };
