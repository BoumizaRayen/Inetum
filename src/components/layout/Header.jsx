/**
 * SmartTender AI — Header
 */

export default function Header({ title, subtitle }) {
    return (
        <header className="px-10 py-8 bg-bg-primary">
            <div className="max-w-5xl mx-auto">
                <h2 className="text-3xl font-bold text-text-primary tracking-tight">{title}</h2>
                {subtitle && <p className="text-text-secondary mt-2 text-base">{subtitle}</p>}
            </div>
        </header>
    );
}
