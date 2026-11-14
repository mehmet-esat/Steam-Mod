import { ReactNode } from 'react';
import { c } from '../steam/classes';

/** Native "AppDetailsSection" with a section header, as on owned-game pages. */
export function Section({ title, children, right }: { title: string; children: ReactNode; right?: boolean }) {
	return (
		<div className={c('section', 'AppDetailsSection') + ' Panel ns-section'}>
			<h2 className={c('header', 'SectionHeader', 'PadLeft') + ' ns-reset'}>
				<div className={c('header', 'Label')}>
					<div className={c('header', 'LabelText')}>{title}</div>
				</div>
			</h2>
			{right ? <div className={c('section', 'RightColumnSection') + ' Panel'}>{children}</div> : <div className="Panel">{children}</div>}
		</div>
	);
}
