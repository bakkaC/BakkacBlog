import type { ReactNode } from 'react';
import { withBase } from '../../lib/site-taxonomy';
import Noise from '../ui/Noise';
import '../../styles/home-card-backdrop.css';

interface HomeCardBackdropProps {
  baseUrl: string;
}

/**
 * Ambient bloom from the gray underlay sheet (grain + line art), not the live
 * front card. Tuned via `--hcb-*` CSS variables.
 */
export default function HomeCardBackdrop({ baseUrl }: HomeCardBackdropProps): ReactNode {
  const lineartSrc = withBase(baseUrl, '/vectors/home-underlay-lineart.png');

  return (
    <div className="home-card-backdrop" aria-hidden="true">
      <div className="home-card-backdrop__bloom">
        <div className="home-card-backdrop__underlay">
          <div className="home-card-backdrop__sheet">
            <Noise
              patternRefreshInterval={0}
              patternAlpha={22}
              className="mix-blend-multiply opacity-40"
            />
            <img
              src={lineartSrc}
              alt=""
              draggable={false}
              width={758}
              height={815}
              decoding="async"
              loading="lazy"
              className="home-card-backdrop__lineart"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
