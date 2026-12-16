import type { SVGProps } from 'react';
import { Ref, forwardRef } from 'react';
import { DefaultTheme, useTheme } from 'styled-components';

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'fill' | 'stroke'> {
  /**
   * @default "currentColor"
   */
  fill?: (string & {});
  stroke?: (string & {});
}
const SvgIcon = (
  { fill: fillProp = 'currentColor', stroke: strokeProp, ...props }: IconProps,
  ref: Ref<SVGSVGElement>
) => {


  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width={20}
      height={20}
      fill="none"
      stroke="none"
      ref={ref}
      {...props}
    >
      <path
        d="M11.5,17.9 L11,17.9 Q7.4,17.9 7.4,21.5 L7.4,37 Q7.4,40.6 11,40.6 L37,40.6 Q40.6,40.6 40.6,37 L40.6,21.5 Q40.6,17.9 37,17.9 L36.5,17.9 Q35.51,17.9 34.8,17.2 Q34.1,16.49 34.1,15.5 Q34.1,14.51 34.8,13.8 Q35.51,13.1 36.5,13.1 L37,13.1 Q40.48,13.1 42.94,15.56 Q45.4,18.02 45.4,21.5 L45.4,37 Q45.4,40.48 42.94,42.94 Q40.48,45.4 37,45.4 L11,45.4 Q7.52,45.4 5.06,42.94 Q2.6,40.48 2.6,37 L2.6,21.5 Q2.6,18.02 5.06,15.56 Q7.52,13.1 11,13.1 L11.5,13.1 Q12.49,13.1 13.2,13.8 Q13.9,14.51 13.9,15.5 Q13.9,16.49 13.2,17.2 Q12.49,17.9 11.5,17.9 ZM7.84,23.51 L21.34,32.61 Q24,34.46 26.63,32.63 L40.16,23.51 Q40.98,22.95 41.96,23.14 Q42.93,23.33 43.49,24.16 Q44.05,24.98 43.86,25.96 Q43.67,26.93 42.84,27.49 L29.37,36.57 Q24,40.31 18.66,36.59 L5.16,27.49 Q4.33,26.93 4.14,25.96 Q3.95,24.98 4.51,24.16 Q5.07,23.33 6.04,23.14 Q7.02,22.95 7.84,23.51 ZM24,3.5 C24,3.5 15.5,12.8 15.5,19.2 A8.5 8.5 0 0 0 32.5,19.2 C32.5,12.8 24,3.5 24,3.5 Z"
        fill="currentColor"
      />
    </svg>
  );
};
const ForwardRef = forwardRef(SvgIcon);
export default ForwardRef;
