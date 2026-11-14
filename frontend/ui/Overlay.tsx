import { ReactNode, useEffect, useRef } from 'react';

/** Full-window dialog drawn inside the library window (own styling, Steam look). */
export function Overlay({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		// Components render into the library popup's document, not SharedJSContext's.
		const doc = ref.current?.ownerDocument;
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
		doc?.addEventListener('keydown', onKey);
		return () => doc?.removeEventListener('keydown', onKey);
	}, [onClose]);
	return (
		<div ref={ref} className="ns-overlay" onClick={onClose}>
			<div className="ns-dialog" onClick={(e) => e.stopPropagation()}>
				<div className="ns-dialog-header">
					<span>{title}</span>
					<button className="ns-close" onClick={onClose}>
						✕
					</button>
				</div>
				<div className="ns-dialog-body">{children}</div>
				{footer && <div className="ns-dialog-footer">{footer}</div>}
			</div>
		</div>
	);
}
