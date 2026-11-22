import type { ReactNode } from 'react';
import { withBase } from '../../lib/site-taxonomy';
import '../../styles/home-card-backdrop.css';

interface HomeCardBackdropProps {
  baseUrl: string;
}

/**
 * Ambient line-art PNG seated on the paper wash — not a faux card sheet.
 * Placement/blur via `--hcb-*` CSS variables.
 */
export default function HomeCardBackdrop({ baseUrl }: HomeCardBackdropProps): ReactNode {
  const lineartSrc = withBase(baseUrl, '/vectors/home-underlay-lineart.png');

  return (
    <div className="home-card-backdrop" aria-hidden="true">
      <div className="home-card-backdrop__bloom">
        <img
          src={lineartSrc}
          alt=""
          draggable={false}
          width={758}
          height={815}
          decoding="async"
          loading="lazy"
          className="home-card-backdrop__image"
        />
      </div>
    </div>
  );
}
