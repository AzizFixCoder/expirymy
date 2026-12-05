import type { ChangeEvent, Dispatch, RefObject, SetStateAction } from "react";
import { selectAllOnFocus } from "../components/inputBehaviors";
import { Button, Icon } from "../components/ui";
import { rm } from "../lib/foods";
import { QUICK_DATES, dateIn, emptyRow, rowInvalid, type Row, type ScanState } from "../lib/rows";

export function AddPage({
  importMode,
  setImportMode,
  uploadRef,
  handleReceipt,
  scan,
  fileName,
  askCloudNow,
  rows,
  setRows,
  setRow,
  suggestFor,
  triedSave,
  saveAll,
}: {
  importMode: string;
  setImportMode: (mode: string) => void;
  uploadRef: RefObject<HTMLInputElement | null>;
  handleReceipt: (e: ChangeEvent<HTMLInputElement>) => void;
  scan: ScanState;
  fileName: string;
  askCloudNow: () => void;
  rows: Row[];
  setRows: Dispatch<SetStateAction<Row[]>>;
  setRow: (i: number, patch: Partial<Row>) => void;
  suggestFor: (i: number) => void;
  triedSave: boolean;
  saveAll: () => void;
}) {
  return (
    <>
      <h1 className="page-title">Add groceries</h1>
      <div className="segmented">
        {["Scan receipt", "Manual"].map((mode) => (
          <button
            className={importMode === mode ? "selected" : ""}
            onClick={() => setImportMode(mode)}
            key={mode}
          >
            {mode}
          </button>
        ))}
      </div>
      {importMode === "Scan receipt" && (
        <>
          <input
            ref={uploadRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={handleReceipt}
          />
          {scan.status === "scanning" ? (
            <div className="card progress" role="status" aria-live="polite">
              <span>{scan.stage}…</span>
              <div className="bar">
                <span style={{ width: `${scan.percent}%` }} />
              </div>
            </div>
          ) : (
            <button className="banner" onClick={() => uploadRef.current?.click()}>
              <span>
                <strong>{fileName ? "Scan another" : "Scan receipt"}</strong>
                <small>JPG or PNG</small>
              </span>
              <span className="banner-icon">
                <Icon name="camera" size={30} />
              </span>
            </button>
          )}
          {scan.status === "done" && (
            <div className={`card scan-result ${scan.quality.level}`} role="status">
              <strong>
                {scan.found} items · {scan.matched} recognised
                {scan.source === "cloud" && " · cloud"}
              </strong>
              {scan.total !== null && <span className="ok">Total {rm(scan.total)} matches</span>}
              {scan.quality.reasons.length > 0 && (
                <ul>
                  {scan.quality.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {scan.status === "error" && (
            <p className="error" role="alert">
              {scan.message}
            </p>
          )}
          {(scan.status === "done" || scan.status === "error") && (
            <>
              {scan.cloudNote && <p className="muted note">{scan.cloudNote}</p>}
              {scan.canAskCloud && (
                <div className="cloud">
                  <Button variant="outline" onClick={askCloudNow}>
                    <Icon name="search" size={17} /> Ask cloud AI
                  </Button>
                  <small className="muted">Sends the photo to Google Gemini</small>
                </div>
              )}
            </>
          )}
        </>
      )}
      <div className="entries">
        {rows.map((row, i) => (
          <div className={`card entry ${triedSave && rowInvalid(row) ? "invalid" : ""}`} key={i}>
            <div className="entry-top">
              <input
                className="entry-name"
                aria-label="Item name"
                aria-invalid={triedSave && !row.name.trim()}
                placeholder="Item name, e.g. Susu"
                value={row.name}
                onChange={(e) => setRow(i, { name: e.target.value })}
                onBlur={() => suggestFor(i)}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
              {row.ai && (
                <span className={`pill ${row.unknown && !row.ai.learned ? "soon" : "fresh"}`}>
                  {row.ai.learned
                    ? "Learned"
                    : row.unknown
                      ? "Check"
                      : `${Math.round(row.ai.confidence * 100)}%`}
                </span>
              )}
              {rows.length > 1 && (
                <button
                  className="icon-btn"
                  aria-label="Remove item"
                  onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))}
                >
                  <Icon name="trash" size={18} />
                </button>
              )}
            </div>
            {row.ai && <p className="raw">{row.ai.raw}</p>}
            <div className="entry-grid">
              <label>
                Qty
                <input
                  type="text"
                  inputMode="decimal"
                  onFocus={selectAllOnFocus}
                  aria-invalid={triedSave && !(+row.qty > 0)}
                  value={row.qty}
                  onChange={(e) => setRow(i, { qty: e.target.value })}
                />
              </label>
              <label>
                Unit
                <input
                  onFocus={selectAllOnFocus}
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={row.unit}
                  onChange={(e) => setRow(i, { unit: e.target.value })}
                />
              </label>
              <label>
                RM
                <input
                  type="text"
                  inputMode="decimal"
                  onFocus={selectAllOnFocus}
                  placeholder="0.00"
                  value={row.cost}
                  onChange={(e) => setRow(i, { cost: e.target.value })}
                />
              </label>
            </div>
            <div className="entry-date">
              <label>
                <span>
                  Expiry
                  {(row.est || row.ai?.shelfDays) && !row.unknown && (
                    <span className="muted"> · estimated</span>
                  )}
                </span>
                <input
                  type="date"
                  disabled={row.unknown}
                  aria-invalid={triedSave && !row.unknown && !row.date}
                  value={row.date}
                  onChange={(e) => setRow(i, { date: e.target.value, est: false })}
                />
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={row.unknown}
                  onChange={(e) => setRow(i, { unknown: e.target.checked })}
                />
                No date
              </label>
            </div>
            <div className="quick-dates" role="group" aria-label="Quick expiry">
              {QUICK_DATES.map(([label, n]) => (
                <button
                  key={label}
                  type="button"
                  className={!row.unknown && row.date === dateIn(n) ? "selected" : ""}
                  onClick={() => setRow(i, { date: dateIn(n), unknown: false, est: false })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        ))}
        <Button variant="outline" onClick={() => setRows((rs) => [...rs, emptyRow()])}>
          <Icon name="plus" size={18} /> Add item
        </Button>
      </div>
      <div className="save-bar">
        <span>
          {rows.length} {rows.length === 1 ? "item" : "items"}
        </span>
        <Button onClick={saveAll}>
          <Icon name="check" size={18} /> Save
        </Button>
      </div>
    </>
  );
}
