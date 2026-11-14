// Styles for the parts that have no reusable native class. All classes are prefixed "ns-".
export const NS_STYLE_ID = 'ns-native-shortcuts-style';

export const CSS = `
.ns-hidden { display: none !important; }
.ns-reset { margin: 0; padding: 0; }
.ns-clickable { cursor: pointer; }
.ns-section { margin-bottom: 16px; }

.ns-statbar { width: 64px; height: 4px; margin-top: 4px; background: rgba(255,255,255,0.12); border-radius: 2px; overflow: hidden; }
.ns-statbar-fill, .ns-progress-fill { height: 100%; background: linear-gradient(90deg, #1a9fff 0%, #1465cf 100%); }
.ns-progress { width: 100%; height: 6px; margin-top: 8px; background: rgba(255,255,255,0.1); border-radius: 3px; overflow: hidden; }

.ns-iconrow { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0; }
.ns-achicon { width: 40px; height: 40px; border-radius: 3px; display: block; }
.ns-locked { filter: grayscale(1); opacity: 0.45; }
.ns-remainder { width: 40px; height: 40px; border: 1px solid rgba(255,255,255,0.2); border-radius: 3px; display: flex; align-items: center; justify-content: center; color: #dcdedf; font-size: 14px; font-weight: 600; }
.ns-event-card { display: flex !important; flex-direction: row !important; align-items: flex-start; gap: 16px; padding: 12px !important; }
.ns-event-img { flex: 0 0 230px; width: 230px !important; height: auto !important; }
.ns-event-img img { width: 100% !important; height: auto !important; display: block; border-radius: 2px; }
.ns-event-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.ns-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 8px; margin: 8px 0 12px; }
.ns-card { transition: transform 0.15s ease; }
.ns-card:hover { transform: translateY(-3px); }
.ns-card img { width: 100%; height: auto; display: block; border-radius: 4px; filter: saturate(0.1) brightness(0.8); box-shadow: 0 2px 6px rgba(0,0,0,0.5); }
.ns-card-title { font-size: 10px; color: #8b929a; margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-transform: uppercase; letter-spacing: 0.5px; }
.ns-featured-icon { width: 64px !important; height: 64px !important; flex-shrink: 0; border-radius: 3px; }
.ns-buttonrow { display: flex; justify-content: flex-end; }

.ns-button { background: rgba(255,255,255,0.1); color: #dcdedf; border: none; border-radius: 2px; padding: 8px 14px; font-size: 13px; cursor: pointer; }
.ns-button:hover { background: rgba(255,255,255,0.2); color: #fff; }
.ns-armed { background: #b3261e !important; color: #fff !important; }
.ns-button-secondary { background: transparent; border: 1px solid rgba(255,255,255,0.15); }

.ns-overlay { position: fixed; inset: 0; z-index: 10000; background: rgba(0,0,0,0.7); display: flex; align-items: center; justify-content: center; }
.ns-dialog { width: min(820px, 90vw); max-height: 85vh; display: flex; flex-direction: column; background: linear-gradient(180deg, #2a2f38 0%, #1b1f26 100%); box-shadow: 0 10px 40px rgba(0,0,0,0.6); border-radius: 4px; color: #dcdedf; }
.ns-dialog-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; font-size: 18px; font-weight: 700; color: #fff; border-bottom: 1px solid rgba(255,255,255,0.08); }
.ns-close { background: none; border: none; color: #8b929a; font-size: 16px; cursor: pointer; }
.ns-close:hover { color: #fff; }
.ns-dialog-body { padding: 14px 20px; overflow-y: auto; }
.ns-dialog-footer { display: flex; gap: 8px; justify-content: flex-end; padding: 12px 20px; border-top: 1px solid rgba(255,255,255,0.08); }
.ns-hint { color: #8b929a; font-size: 13px; margin-bottom: 10px; }

.ns-achlist { display: flex; flex-direction: column; gap: 6px; }
.ns-achrow { display: flex; align-items: center; gap: 12px; padding: 8px; background: rgba(0,0,0,0.25); border-radius: 3px; }
.ns-achrow:hover { background: rgba(255,255,255,0.06); }
.ns-achrow.ns-unlocked { background: rgba(26,159,255,0.08); }
.ns-achicon-lg { width: 56px; height: 56px; border-radius: 3px; flex-shrink: 0; }
.ns-achtext { flex: 1; min-width: 0; }
.ns-achname { color: #fff; font-weight: 600; font-size: 14px; }
.ns-achdesc { color: #8b929a; font-size: 13px; }
.ns-achdate { color: #8b929a; font-size: 12px; white-space: nowrap; }
.ns-unlocked .ns-achdate { color: #1a9fff; }

.ns-input { width: 100%; box-sizing: border-box; padding: 8px 10px; margin-bottom: 10px; background: rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.12); border-radius: 2px; color: #fff; font-size: 14px; }
.ns-results { display: flex; flex-direction: column; gap: 4px; }
.ns-result { display: flex; align-items: center; gap: 10px; padding: 6px; border-radius: 2px; }
.ns-result:hover, .ns-result.ns-current { background: rgba(255,255,255,0.08); }
.ns-result img { width: 120px; height: 45px; object-fit: cover; border-radius: 2px; }
.ns-appid { margin-left: auto; color: #5c6168; font-size: 12px; }
.ns-match-link { opacity: 0.7; }
.ns-links { display: flex !important; flex-wrap: wrap; height: auto !important; min-height: 33px; }
.ns-links > * { position: static !important; }
`;
