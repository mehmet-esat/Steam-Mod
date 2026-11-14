// Turkish formatting that matches the Steam client's own labels.

const SHORT_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const LONG_MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

const decimal = (n: number, digits: number) => {
	const fixed = n.toFixed(digits);
	const trimmed = digits > 0 ? fixed.replace(/\.?0+$/, '') : fixed;
	return trimmed.replace('.', ',');
};

export function formatPlaytime(minutes: number): string {
	if (!minutes || minutes <= 0) return '';
	if (minutes < 60) return `${Math.round(minutes)} dakika`;
	return `${decimal(minutes / 60, 1)} saat`;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function formatLastPlayed(rt: number, now: number): string {
	if (!rt || rt <= 0) return '';
	const d = new Date(rt * 1000);
	const n = new Date(now * 1000);
	const days = Math.round((startOfDay(n) - startOfDay(d)) / 86400000);
	if (days === 0) return 'Bugün';
	if (days === 1) return 'Dün';
	const base = `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}`;
	return d.getFullYear() === n.getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

export function formatDayHeading(rt: number, now: number): string {
	const d = new Date(rt * 1000);
	const base = `${d.getDate()} ${LONG_MONTHS[d.getMonth()]}`;
	return d.getFullYear() === new Date(now * 1000).getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

export function formatBytes(n: number): string {
	if (n < 0) return '—';
	const GB = 1024 ** 3;
	const MB = 1024 ** 2;
	if (n >= GB) return `${(n / GB).toFixed(2).replace('.', ',')} GB`;
	return `${(n / MB).toFixed(2).replace('.', ',')} MB`;
}
