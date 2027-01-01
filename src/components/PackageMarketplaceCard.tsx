import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BedDouble, Car, Check, Heart, Plane, Scale, UtensilsCrossed } from 'lucide-react';
import { destinations, formatINR } from '../data/travel';
import { formatLocation } from '../lib/filters';
import type { TravelPackage } from '../types';
import { Image, useWishlist } from './Shared';

export type PackageCardVariant = 'grid' | 'compact' | 'featured' | 'related' | 'saved';

export interface PackageMarketplaceCardProps {
  item: TravelPackage;
  variant?: PackageCardVariant;
  index?: number;
  compared?: boolean;
  compareDisabled?: boolean;
  onToggleCompare?: (pkgId: string) => void;
}

export function PackageMarketplaceCard({
  item,
  variant = 'grid',
  index = 0,
  compared = false,
  compareDisabled = false,
  onToggleCompare,
}: PackageMarketplaceCardProps) {
  const wish = useWishlist();
  const reduce = useReducedMotion();
  const wishId = `package:${item.slug}`;
  const isSaved = wish.has(wishId);
  const destination = destinations.find((d) => d.id === item.destinationId);
  const locationLabel = formatLocation(destination?.name || item.country, item.country);
  const showFullInclusions = variant === 'compact' || variant === 'featured';

  return (
    <motion.article
      className={`pkg-mcard pkg-mcard--${variant} ${compared ? 'is-compared' : ''}`}
      whileHover={reduce || variant === 'saved' ? undefined : { y: -4 }}
      transition={{ duration: 0.22 }}
    >
      <div className="pkg-mcard-media">
        <Link to={`/packages/${item.slug}`} className="pkg-mcard-img-link" aria-label={`View ${item.title} details`}>
          <Image
            src={item.heroImage}
            alt={`${item.title} — ${locationLabel}`}
            className="pkg-mcard-img"
            loading={index < 2 ? 'eager' : 'lazy'}
          />
          <span className="image-shade" aria-hidden="true" />
          <span className="pkg-mcard-category">{item.category}</span>
        </Link>
        <button
          type="button"
          className={`save-button pkg-mcard-save ${isSaved ? 'is-saved' : ''}`}
          aria-label={isSaved ? `Remove ${item.title} from saved journeys` : `Save ${item.title}`}
          aria-pressed={isSaved}
          onClick={() => wish.toggle(wishId)}
        >
          <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>

      <div className="pkg-mcard-body">
        <div className="pkg-mcard-meta">
          <span>{locationLabel}</span>
          <i aria-hidden="true">·</i>
          <span>{item.durationNights}N / {item.durationDays}D</span>
          {variant !== 'saved' && (
            <>
              <i aria-hidden="true">·</i>
              <span>{item.type}</span>
            </>
          )}
        </div>

        <Link to={`/packages/${item.slug}`} className="pkg-mcard-title">
          {item.title}
        </Link>

        {variant !== 'saved' && <p className="pkg-mcard-summary">{item.summary}</p>}

        {variant !== 'saved' && (
          <ul className="pkg-mcard-highlights" aria-label="Key highlights">
            {item.highlights.slice(0, variant === 'compact' ? 3 : 2).map((h) => (
              <li key={h}>
                <Check size={12} aria-hidden="true" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        )}

        {variant !== 'saved' && (
          <div className="pkg-mcard-inclusions" aria-label="Sample itinerary details">
            {showFullInclusions && (
              <span>
                <BedDouble size={12} aria-hidden="true" />
                {item.hotelCategory}
              </span>
            )}
            {item.transferIncluded && (
              <span>
                <Car size={12} aria-hidden="true" />
                Transfers
              </span>
            )}
            {item.mealsIncluded && (
              <span>
                <UtensilsCrossed size={12} aria-hidden="true" />
                {item.mealsIncluded}
              </span>
            )}
            <span>
              <Plane size={12} aria-hidden="true" />
              {item.flightIncluded ? 'Flights incl.' : 'Flights excl.'}
            </span>
          </div>
        )}

        <div className="pkg-mcard-footer">
          <div className="pkg-mcard-price">
            <small>ILLUSTRATIVE FROM</small>
            <strong>
              {formatINR(item.priceFromINR)} <span>/ person</span>
            </strong>
          </div>

          <div className="pkg-mcard-actions">
            {onToggleCompare && (
              <button
                type="button"
                className={`pkg-compare-btn ${compared ? 'is-active' : ''}`}
                aria-pressed={compared}
                disabled={!compared && compareDisabled}
                onClick={() => onToggleCompare(item.id)}
                aria-label={
                  compared
                    ? `Remove ${item.title} from comparison`
                    : compareDisabled
                      ? `Comparison full (maximum 3 journeys)`
                      : `Compare ${item.title}`
                }
                title={!compared && compareDisabled ? 'Maximum 3 journeys can be compared' : undefined}
              >
                <Scale size={14} aria-hidden="true" />
                <span>{compared ? 'Added' : 'Compare'}</span>
              </button>
            )}

            <Link to={`/packages/${item.slug}`} className="pkg-mcard-cta">
              <span>Explore</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
