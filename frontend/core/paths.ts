// Folder of a non-Steam shortcut, from Steam's (possibly quoted) exe and start-dir fields.
export function shortcutDir(exe: string, startDir: string): string {
	const dir = startDir.replace(/"/g, '').trim();
	if (dir) return dir;
	return exe.replace(/"/g, '').trim().replace(/[\\/][^\\/]*$/, '');
}
