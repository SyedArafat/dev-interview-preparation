import './Loader.css'

const LINE_WIDTHS = [82, 64, 91, 73, 58, 86, 69, 77]

/** One shimmering placeholder block. Size it with props or a class. */
export function Skeleton({ w, h, r, className = '', style }) {
  return (
    <span
      className={`sk ${className}`}
      style={{ width: w, height: h, borderRadius: r, ...style }}
    />
  )
}

/**
 * Wraps placeholder content. Screen readers hear the label once;
 * the placeholder shapes themselves are hidden from them.
 */
export function LoadingRegion({ label = 'Loading', className = '', children }) {
  return (
    <div className={`sk-region ${className}`} role="status" aria-live="polite" aria-busy="true">
      <span className="sk-label">{label}</span>
      <div className="sk-region__body" aria-hidden="true">{children}</div>
    </div>
  )
}

/** Branded loader for moments when the layout is not known yet (auth checks). */
export function AppLoader({ label = 'Loading…', fullScreen = false }) {
  return (
    <div
      className={`app-loader ${fullScreen ? 'app-loader--full' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="app-loader__mark" aria-hidden="true">
        <span className="app-loader__ring" />
        <span className="app-loader__logo">&lt;/&gt;</span>
      </div>
      <p className="app-loader__label">{label}</p>
    </div>
  )
}

/** Placeholder for the admin list/table screens. */
export function TableSkeleton({ rows = 8, label = 'Loading' }) {
  return (
    <LoadingRegion label={label} className="sk-table">
      <div className="sk-table__head">
        <Skeleton className="sk-table__title" />
        <Skeleton className="sk-table__search" />
      </div>
      <div className="sk-table__rows">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="sk-table__row">
            <Skeleton className="sk-table__thumb" />
            <div className="sk-table__text">
              <Skeleton h={12} w={`${LINE_WIDTHS[i % LINE_WIDTHS.length]}%`} />
              <Skeleton h={10} w={`${LINE_WIDTHS[(i + 3) % LINE_WIDTHS.length] / 2}%`} />
            </div>
            <Skeleton className="sk-table__pill" />
            <Skeleton className="sk-table__action" />
            <Skeleton className="sk-table__action" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  )
}

/** Placeholder for the admin edit forms. */
export function FormSkeleton({ fields = 4, label = 'Loading' }) {
  return (
    <LoadingRegion label={label} className="sk-form">
      <Skeleton className="sk-form__title" />
      <Skeleton className="sk-form__sub" />
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="sk-form__field">
          <Skeleton h={11} w={110} />
          <Skeleton className={i === fields - 1 ? 'sk-form__input sk-form__input--tall' : 'sk-form__input'} />
        </div>
      ))}
      <Skeleton className="sk-form__button" />
    </LoadingRegion>
  )
}

