import styles from './callout-leader.module.css';

export function CalloutLeader() {
  return <i className={styles.leader} data-callout-leader aria-hidden="true" />;
}

// Target coordinates are relative to the panel. Start at its nearest edge.
export function placeLeader(panel: HTMLElement, targetX: number, targetY: number) {
  const lineX = Math.max(0, Math.min(panel.offsetWidth, targetX));
  const lineY = Math.max(0, Math.min(panel.offsetHeight, targetY));
  const deltaX = targetX - lineX;
  const deltaY = targetY - lineY;
  panel.style.setProperty('--line-left', lineX + 'px');
  panel.style.setProperty('--line-top', lineY + 'px');
  panel.style.setProperty('--line-length', Math.hypot(deltaX, deltaY) + 'px');
  panel.style.setProperty('--line-angle', Math.atan2(deltaY, deltaX) + 'rad');
}
