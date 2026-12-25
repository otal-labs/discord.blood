// A message with a slash in it: what a user sends a bot. public/favicon.svg is the same drawing.
export function Mark() {
	return (
		<svg className="site-mark" viewBox="0 0 24 24" aria-hidden="true">
			<path fill="var(--brand)" d="M7 2h10a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5h-5.2L7.4 22.6A.85.85 0 0 1 6 22v-3.1A5 5 0 0 1 2 14V7a5 5 0 0 1 5-5Z" />
			<path stroke="var(--brand-foreground)" strokeWidth="2.4" strokeLinecap="round" d="M14.2 6.6 9.8 14.4" />
		</svg>
	);
}
