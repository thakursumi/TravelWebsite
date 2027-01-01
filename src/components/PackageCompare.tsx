import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Scale, Trash2, X } from 'lucide-react';
import { destinations, formatINR } from '../data/travel';
import { formatLocation } from '../lib/filters';
import type { TravelPackage } from '../types';
import { Image, keepFocusInside } from './Shared';

interface PackageCompareProps {
  selected: TravelPackage[];
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onRemove: (pkgId: string) => void;
  onClear: () => void;
}

function allEqual(values: string[]): boolean {
  if (values.length <= 1) return false;
  return values.every((v) => v === values[0]);
}

export function PackageCompare({
  selected,
  isOpen,
  onOpen,
  onClose,
  onRemove,
  onClear,
}: PackageCompareProps) {
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector<HTMLElement>('.compare-close')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else keepFocusInside(e, dialogRef.current);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
      prevFocus?.focus();
    };
  }, [isOpen, onClose]);

  const destMap = new Map(destinations.map((d) => [d.id, d]));
  const prices = selected.map((p) => p.priceFromINR);
  const lowestPrice = prices.length > 1 ? Math.min(...prices) : null;
  const hasPriceSpread = lowestPrice !== null && new Set(prices).size > 1;

  const rows: { label: string; values: string[]; note?: boolean }[] = [
    {
      label: 'Destination',
      values: selected.map((p) => formatLocation(destMap.get(p.destinationId)?.name || p.country, p.country)),
    },
    {
      label: 'Region & type',
      values: selected.map((p) => `${p.region} · ${p.type}`),
    },
    {
      label: 'Duration',
      values: selected.map((p) => `${p.durationDays} days / ${p.durationNights} nights`),
    },
    {
      label: 'Illustrative price',
      values: selected.map((p) => `${formatINR(p.priceFromINR)} / person`),
      note: true,
    },
    {
      label: 'Primary category',
      values: selected.map((p) => p.category),
    },
    {
      label: 'Travel styles',
      values: selected.map((p) => p.travelStyles.join(', ')),
    },
    {
      label: 'Key highlights',
      values: selected.map((p) => p.highlights.join(' · ')),
    },
    {
      label: 'Accommodation',
      values: selected.map((p) => p.hotelCategory),
    },
    {
      label: 'Meals',
      values: selected.map((p) => p.mealsIncluded || 'Not specified'),
    },
    {
      label: 'Transfers',
      values: selected.map((p) => (p.transferIncluded ? 'Private transfers included' : 'Not included')),
    },
    {
      label: 'Flights',
      values: selected.map((p) => (p.flightIncluded ? 'Included' : 'Not included unless stated')),
    },
    {
      label: 'Sample inclusions',
      values: selected.map((p) => p.inclusions.join('; ')),
    },
    {
      label: 'Exclusions',
      values: selected.map((p) => p.exclusions.join('; ')),
    },
    {
      label: 'Visa notes',
      values: selected.map((p) => p.visaInformation || 'Confirm with official authorities'),
    },
  ];

  const visibleRows = onlyDifferences ? rows.filter((r) => !allEqual(r.values)) : rows;

  return (
    <>
      <AnimatePresence>
        {selected.length > 0 && !isOpen && (
          <motion.aside
            className="pkg-compare-tray"
            aria-label="Selected journeys for comparison"
            initial={reduce ? false : { y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { y: 80, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.25 }}
          >
            <div className="pkg-compare-tray-inner">
              <div className="pkg-compare-tray-meta">
                <Scale size={16} aria-hidden="true" />
                <strong>Compare ({selected.length}/3)</strong>
                <div className="pkg-compare-thumbs">
                  {selected.map((pkg) => (
                    <span className="pkg-compare-pill" key={pkg.id}>
                      <img src={pkg.heroImage} alt="" />
                      <span>{pkg.title}</span>
                      <button
                        type="button"
                        onClick={() => onRemove(pkg.id)}
                        aria-label={`Remove ${pkg.title} from comparison`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              <div className="pkg-compare-tray-actions">
                <button type="button" className="pkg-compare-clear" onClick={onClear}>
                  Clear
                </button>
                <button
                  type="button"
                  className="button button-gold pkg-compare-open"
                  onClick={onOpen}
                  disabled={selected.length < 2}
                >
                  {selected.length < 2 ? 'Select 1 more' : `Compare ${selected.length} journeys`}
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && selected.length > 0 && (
          <motion.div
            className="pkg-compare-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pkg-compare-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
          >
            <motion.div
              ref={dialogRef}
              className="pkg-compare-modal"
              initial={reduce ? false : { y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { y: 24, opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.24 }}
            >
              <div className="pkg-compare-header">
                <div>
                  <span className="eyebrow">SIDE-BY-SIDE COMPARISON</span>
                  <h2 id="pkg-compare-title">Compare <em>{selected.length} {selected.length === 1 ? 'journey' : 'journeys'}.</em></h2>
                </div>
                <div className="pkg-compare-header-controls">
                  {selected.length > 1 && (
                    <label className="pkg-diff-toggle">
                      <input
                        type="checkbox"
                        checked={onlyDifferences}
                        onChange={(e) => setOnlyDifferences(e.target.checked)}
                      />
                      <span>Show differences only</span>
                    </label>
                  )}
                  <button type="button" className="pkg-compare-clear" onClick={onClear}>
                    <Trash2 size={14} aria-hidden="true" /> Clear all
                  </button>
                  <button type="button" className="icon-button compare-close" onClick={onClose} aria-label="Close comparison">
                    <X />
                  </button>
                </div>
              </div>

              <div className="pkg-compare-scroll">
                <table className="pkg-compare-table">
                  <thead>
                    <tr>
                      <th scope="col" className="pkg-compare-label-col">Attribute</th>
                      {selected.map((pkg) => (
                        <th scope="col" key={pkg.id} className="pkg-compare-pkg-col">
                          <div className="pkg-compare-col-head">
                            <Image src={pkg.heroImage} alt={pkg.title} className="pkg-compare-head-img" />
                            <h3>{pkg.title}</h3>
                            <div className="pkg-compare-col-links">
                              <Link to={`/packages/${pkg.slug}`} onClick={onClose} className="text-link">
                                Details <ArrowRight size={13} />
                              </Link>
                              <Link to={`/plan-your-trip?destination=${encodeURIComponent(pkg.destinationId)}`} onClick={onClose} className="text-link">
                                Plan trip <ArrowRight size={13} />
                              </Link>
                            </div>
                            <button
                              type="button"
                              className="pkg-compare-remove"
                              onClick={() => onRemove(pkg.id)}
                              aria-label={`Remove ${pkg.title}`}
                            >
                              <X size={13} aria-hidden="true" /> Remove
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((row) => {
                      const equal = allEqual(row.values);
                      return (
                        <tr key={row.label} className={equal ? 'is-identical' : 'is-diff'}>
                          <th scope="row">{row.label}</th>
                          {row.values.map((val, idx) => {
                            const pkg = selected[idx];
                            const isLowest = row.note && hasPriceSpread && pkg.priceFromINR === lowestPrice;
                            return (
                              <td key={`${row.label}-${pkg.id}`}>
                                <span>{val}</span>
                                {isLowest && (
                                  <small className="pkg-compare-badge">
                                    <Check size={11} aria-hidden="true" /> Lowest indicative estimate
                                  </small>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <p className="pkg-compare-footnote">
                All prices and itinerary details are illustrative sample estimates stored locally in your browser. Final quotations depend on travel dates, room selection and availability.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
