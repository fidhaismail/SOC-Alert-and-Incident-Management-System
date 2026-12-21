export default function Badge({ children, className }) {
  const cls = ['badge', className].filter(Boolean).join(' ');
  return <span className={cls}>{children}</span>;
}