import { Moon, Sword, Repeat2 } from 'lucide-react';
import { THEMES } from '@/shared/hooks/useTheme';
export function SidebarFooter({ onSwitch, theme, cycleTheme }) {
	return (
		<footer className='cn-foot'>
			<button onClick={cycleTheme} title='Change theme'>
				{theme === THEMES.DND ? (
					<>
						<Sword />
						D&amp;D theme
					</>
				) : (
					<>
						<Moon />
						Dark theme
					</>
				)}
			</button>
			<button onClick={onSwitch} title='Switch campaign' aria-label='Switch campaign'>
				<Repeat2 />
			</button>
		</footer>
	);
}
