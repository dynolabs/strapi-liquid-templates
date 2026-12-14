import type { IframeHTMLAttributes } from 'react';

type TProps = Omit<IframeHTMLAttributes<HTMLIFrameElement>, 'srcDoc' | 'sandbox'> & {
  html: string;
};

/**
 * Shows rendered email HTML. The frame is sandboxed: scripts in a template or
 * its sample data don't run, and the page can't reach the admin. Links still
 * open in a new tab.
 */
const PreviewFrame = ({ html, style, ...props }: TProps) => (
  <iframe
    {...props}
    srcDoc={html}
    sandbox="allow-popups allow-popups-to-escape-sandbox"
    referrerPolicy="no-referrer"
    style={{ border: 'none', ...style }}
  />
);

export { PreviewFrame };
