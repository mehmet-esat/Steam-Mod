import { useEffect, useState } from 'react';

/** Destructive action: first click arms it ("Emin misin?"), second click within 4 s runs it. */
export function ConfirmButton({ label, onConfirm, className }: { label: string; onConfirm: () => void; className?: string }) {
	const [armed, setArmed] = useState(false);
	useEffect(() => {
		if (!armed) return undefined;
		const t = setTimeout(() => setArmed(false), 4000);
		return () => clearTimeout(t);
	}, [armed]);
	return (
		<button
			className={(className ?? '') + (armed ? ' ns-armed' : '')}
			onClick={() => {
				if (!armed) return setArmed(true);
				setArmed(false);
				onConfirm();
			}}
		>
			{armed ? 'Emin misin? Tekrar tıkla' : label}
		</button>
	);
}
